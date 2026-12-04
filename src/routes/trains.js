import { getPaginatedTrains } from '../models/trains.js';

const trainsPage = (req, res) => {
    res.render('trains', { title: 'Trains' });
};

const trainsApi = async (req, res, next) => {
    try {
        const result = await getPaginatedTrains({
            page: req.query.page,
            limit: req.query.limit,
            search: req.query.search,
            type: req.query.type,
            powerSource: req.query.powerSource,
            sort: req.query.sort
        });
        return res.json(result);
    } catch (error) {
        return next(error);
    }
};

export { trainsApi, trainsPage };
