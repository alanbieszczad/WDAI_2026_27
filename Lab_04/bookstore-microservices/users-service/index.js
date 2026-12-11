const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());

const PORT = 3003;
const JWT_SECRET = "secret_key_jwt_2026";

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './users.sqlite',
    logging: false
});

const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
        tableName: 'users',
        timestamps: false
});

app.post('/api/register', async (req, res) => {
    try {
        const {email, password} = req.body;
        if(!email || !password) {
            return res.status(400).json({message: 'Email and password are required!'});
        }

        const existingUser = await User.findOne({where: {email}});
        if(existingUser) {
            return res.status(409).json({message: 'User with this e=mail already exists'});
        }

        const hashedPassword = await bcrypt.hash(password,10);
        const newUser = await User.create({
            email,
            password: hashedPassword
        });
        
        return res.status(201).json({id: newUser.id});
    } catch(error) {
        return res.status(500).json({message: 'Server Error', error: error.message});
    }
});

app.post('/api/login', async (req, res) => {
   try {
    const {email, password} = req.body;
    if(!email || !password){
        return res.status(400).json({message: 'Email and password are required!'});
    }
    const user = await User.findOne({where: {email}});
    if(!user){
        return res.status(401).json({message: 'Incorrect email or password'});
    }
    const isPasswordValid = await bcrypt.compare(password,user.password);
    if(!isPasswordValid){
        return res.status(401).json({message: 'Incorrect email or password'});
    }

    const token = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        {expiresIn: '2h'}
    );

    return res.status(200).json({token});
   } catch (error) {
    return res.status(500).json({message: 'Server error', error: error.message});
   }
});

sequelize.sync().then(() => {
    app.listen(PORT, () => {
        console.log(`Users service active on http://localhost:${PORT}`);
    });
});