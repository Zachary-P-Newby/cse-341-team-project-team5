
import {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
} from "../models/users.js";

const USERS_PER_PAGE = 10;

/*

{  "data": [],  
"query": {    "search": "wireless",    "category": "electronics"  },   
"pagination": { 
"page": 2,    
"limit": 10,   
 "totalItems": 48,    
 "totalPages": 5,    
 "hasNextPage": true,    
 "hasPreviousPage": true  }}

*/

import mongoose from "mongoose";


function paginateData(data, page=1, query="", role=null) {
  
  const totalItems = data.length;

  const totalPages = Math.ceil(totalItems / USERS_PER_PAGE);

  const hasPrevPage = page == 1 ? false : true;
  const hasNextPage = page < totalPages ? true : false;

  const result = {
    data: data.slice((page - 1) * USERS_PER_PAGE, page * USERS_PER_PAGE),
    query: {search: query, role: role ?? "No Filter"},
    pagination: {
      page: page,
      limit: USERS_PER_PAGE,
      totalItems: totalItems,
      totalPages: totalPages,
      hasNextPage: hasNextPage,
      hasPrevPage: hasPrevPage,

    }
  }

  return result;
}


// GET /api/users
export async function getUsers(req, res) {
  
  const page = req.query.page;
  const query = req.query.query
  const role = req.query.role;
  
  try {
    // Administrators can see every user.
    if (req.user.role === "admin") {
      const users = await getAllUsers(query, role ?? null);

      if (!users || users.length < 1) {return res.status(204).json({message: "No users found"})};
      
      const result = paginateData(users, page ? page : 1, query ? query : "", role ? role : null);
      
      return res.status(200).json(result);
    }

    // Regular users can only see their own information.
    const user = await getUserById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }
    const result = paginateData([user], page ? page : 1);

    return res.status(200).json(result);
  } catch (error) {
    console.error("Error retrieving users:", error);

    return res.status(500).json({
      message: "Unable to retrieve users",
    });
  }
}

// PUT /api/users/:id
export async function updateUserById(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    const isAdmin = req.user.role === "admin";
    const isOwnAccount = req.user.id === id;

    // Only admins or the account owner can update.
    if (!isAdmin && !isOwnAccount) {
      return res.status(403).json({
        message: "You are not authorized to update this user",
      });
    }

    const { name, email } = req.body;

    if (
      (name !== undefined &&
        (typeof name !== "string" || !name.trim())) ||
      (email !== undefined &&
        (typeof email !== "string" ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())))
    ) {
      return res.status(400).json({
        message: "Please provide valid name and email values",
      });
    }

    if (name === undefined && email === undefined) {
      return res.status(400).json({
        message: "Provide at least one field to update",
      });
    }

    const updatedUser = await updateUser(id, { name, email });

    if (!updatedUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      message: "User updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Error updating user:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "That email address is already in use",
      });
    }

    return res.status(500).json({
      message: "Unable to update user",
    });
  }
}

// DELETE /api/users/:id
export async function deleteUserById(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    const isAdmin = req.user.role === "admin";
    const isOwnAccount = req.user.id === id;

    // Only admins or the account owner can delete.
    if (!isAdmin && !isOwnAccount) {
      return res.status(403).json({
        message: "You are not authorized to delete this user",
      });
    }

    const deletedUser = await deleteUser(id);

    if (!deletedUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // End the session if a user deletes their own account.
    if (isOwnAccount) {
      return req.session.destroy((error) => {
        if (error) {
          console.error("Session destruction error:", error);
          return res.status(500).json({
            message: "Account deleted, but session could not be closed",
          });
        }

        res.clearCookie("connect.sid");

        return res.status(200).json({
          message: "Account deleted successfully",
          deletedId: id,
        });
      });
    }

    return res.status(200).json({
      message: "User deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    console.error("Error deleting user:", error);

    return res.status(500).json({
      message: "Unable to delete user",
    });
  }
}
