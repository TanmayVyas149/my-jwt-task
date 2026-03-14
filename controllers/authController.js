const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.register = async (req, res) => {
    try {
        const { email, password } = req.body;
        const existingUser = await User.findOne({ email });
        if (existingUser)
            return res.status(400).json({ message: "User already exists . " });

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({ email, password: hashedPassword });
        await newUser.save();

        res.status(201).json({ message: "user registered successfully" });
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid email or password" })
        }

        const accessToken = jwt.sign(
            { id: user._id },
            process.env.ACCESS_SECRET,
            { expiresIn: '1m' }
        );
        const refreshToken = jwt.sign(
            { id: user._id },
            process.env.REFRESH_SECRET,
            { expiresIn: '7d' }
        );
        user.refreshToken = refreshToken;

        await user.save();

        res.json({ accessToken, refreshToken });

    } catch (err) {
        res.status(500).json({ error: err.message })
    }
};

exports.refreshToken = async (req, res) => {
    try {
        const { token } = req.body;
        if (!token)
            return res.status(401).json({ message: "refersh token is required" });

        const user = await User.findOne({ refreshToken: token });

        if (!user)
            return res.status(403).json({ message: "refresh token is not valid" });

        jwt.verify(token, process.env.REFRESH_SECRET, (err, decoded) => {
            if (err)
                return res.status(403).json({ message: "token is expired or invalid" });
            const newAccessToken = jwt.sign(
                { id: user._id },
                process.env.ACCESS_SECRET,
                { expiresIn: '1m' }
            );
            res.json({ accessToken: newAccessToken });
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
