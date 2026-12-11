const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());

const PORT = 3002;
const BOOKS_SERVICE_URL = 'http://localhost:3001/api/books';
const JWT_SECRET = 'secret_key_jwt_2026';

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './orders.sqlite',
    logging: false
});

const Order = sequelize.define('Order', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    bookId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    tableName: 'orders',
    timestamps: false
});

function authenticateToken(req,res,next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if(!token){
        return res.status(401).json({message: 'No authorization token'});
    }

    jwt.verify(token, JWT_SECRET, (err, user) =>{
        if (err) {
            return res.status(403).json({message: 'Invalid or dead token'});
        }
        req.user = user;
        next();
    });
}

app.get('/api/orders/:userId', async (req,res) => {
    const orders = await Order.findAll({
        where: { userId: req.params.userId}
    });
    return res.status(200).json(orders);
});

app.post('/api/orders', authenticateToken, async (req,res) => {
    try {
        const {userId, bookId, quantity} = req.body;
        if(!userId || !bookId || !quantity) {
            return res.status(400).json({message: 'userId, bookId and quantity are required'});
        }

        let bookResponse;
        try {
            bookResponse = await fetch(`${BOOKS_SERVICE_URL}/${bookId}`);
        } catch (networkErr) {
            return res.status(503).json({message: 'Books service unavailable'});
        }

        if (bookResponse.status === 404){
            return res.status(404).json({message: `Book with id: ${bookId} does not exist`});
        }

        if(!bookResponse.ok) {
            return res.status(502).json({message: 'Error occured during book verification'});
        }

        const newOrder = await Order.create({ userId, bookId, quantity });
        return res.status(201).json({id: newOrder.id})
    } catch (error) {
        return res.status(500).json({message: 'Server error', error: error.message});
    }
});

app.patch('/api/orders/:orderId', authenticateToken, async (req, res) => {
    try {
        const order = await Order.findByPk(req.params.orderId);
        if(!order){
            return res.status(400).json({message: "Order not found"});
        }

        const { quantity, bookId, userId } = req.body;
        if(quantity!==undefined) order.quantity=quantity;
        if(bookId!==undefined) order.bookId=bookId;
        if(userId!==undefined) order.userId=userId;

        await order.save();
        return res.status(200).json(order);
    } catch (error) {
        return res.status(500).json({message: 'Server error', error: error.message});
    }
});

app.delete('/api/orders/:orderId', authenticateToken, async (req, res) => {
    try {
        const order = await Order.findByPk(req.params.orderId);
        if(!order){
            return res.status(404).json({message: 'Order not found'});
        }

        await order.destroy();
        return res.status(200).json({message: 'Order deleted'});
    } catch (error) {
        return res.status(500).json({message: 'Server error', error: error.message})
    }
});

sequelize.sync().then(() => {
    app.listen(PORT, () => {
        console.log(`Orders service works on http://localhost:${PORT}`);
    });
});