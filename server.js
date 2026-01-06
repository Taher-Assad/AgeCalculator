require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { body, param, validationResult } = require('express-validator');
const { parse, differenceInDays, isValid } = require('date-fns');
const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 3000;

// --- Security Middleware ---

// 1. Helmet for security headers
app.use(helmet());

// 2. CORS configuration
app.use(cors());

// 3. Body parsing with limit
app.use(express.json({ limit: '10kb' }));

// 4. Rate Limiting (100 requests per 15 mins)
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// 5. API Key Protection (Optional but recommended)
const apiKeyMiddleware = (req, res, next) => {
    const apiKey = req.headers['x-api-key'];
    if (process.env.API_KEY && apiKey !== process.env.API_KEY) {
        return res.status(401).json({ error: 'Unauthorized: Invalid or missing API Key' });
    }
    next();
};

// --- MongoDB Connection ---
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('Could not connect to MongoDB', err));

// --- Helper Functions ---
const calculateAgeInDays = (dob) => {
    const birthDate = parse(dob, 'dd.MM.yy', new Date());
    if (!isValid(birthDate)) return null;
    const today = new Date();
    return differenceInDays(today, birthDate);
};

// --- API Routes ---

/**
 * POST /api/users
 * Create a new user and calculate age
 */
app.post('/api/users',
    apiKeyMiddleware,
    [
        body('name').trim().isString().notEmpty().withMessage('Name is required'),
        body('dob').matches(/^\d{2}\.\d{2}\.\d{2}$/).withMessage('DOB must be in dd.MM.YY format')
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, dob } = req.body;
        const ageInDays = calculateAgeInDays(dob);

        if (ageInDays === null) {
            return res.status(400).json({ error: 'Invalid date format' });
        }
        if (ageInDays < 0) {
            return res.status(400).json({ error: 'Birth date cannot be in the future' });
        }

        try {
            const newUser = new User({ name, dateOfBirth: dob, calculatedAgeInDays: ageInDays });
            await newUser.save();
            res.status(201).json(newUser);
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
);

/**
 * GET /api/users
 * Get all users
 */
app.get('/api/users', apiKeyMiddleware, async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 });
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

/**
 * PUT /api/users/:id
 * Update a user by ID
 */
app.put('/api/users/:id',
    apiKeyMiddleware,
    [
        param('id').isMongoId().withMessage('Invalid User ID'),
        body('name').optional().trim().isString().notEmpty(),
        body('dob').optional().matches(/^\d{2}\.\d{2}\.\d{2}$/)
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        try {
            const user = await User.findById(req.params.id);
            if (!user) return res.status(404).json({ error: 'User not found' });

            if (req.body.name) user.name = req.body.name;
            if (req.body.dob) {
                const newAge = calculateAgeInDays(req.body.dob);
                if (newAge === null || newAge < 0) {
                    return res.status(400).json({ error: 'Invalid date of birth' });
                }
                user.dateOfBirth = req.body.dob;
                user.calculatedAgeInDays = newAge;
            }

            await user.save();
            res.status(200).json(user);
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
);

/**
 * DELETE /api/users/:id
 * Delete a user by ID
 */
app.delete('/api/users/:id',
    apiKeyMiddleware,
    [param('id').isMongoId().withMessage('Invalid User ID')],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        try {
            const user = await User.findByIdAndDelete(req.params.id);
            if (!user) return res.status(404).json({ error: 'User not found' });
            res.status(200).json({ message: 'User deleted successfully' });
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
);

app.listen(PORT, () => {
    console.log(`Secured AgeCalculator Server running on port ${PORT}`);
});
