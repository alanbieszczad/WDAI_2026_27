const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());

const PORT = 3001;
const JWT_SECRET = "secret_key_jwt_2026";

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './books.sqlite',
    logging: false
});

const Book = sequelize.define('Book', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    author: {
        type: DataTypes.STRING,
        allowNull: false
    },
    year: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    tableName: 'books',
    timestamps: false
});

function authenticateToken(req,res,next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if(!token) {
        return res.status(401).json({message: 'No authorization token'});
    }

    jwt.verify(token,JWT_SECRET,(err,user) => {
        if (err) {
            return res.status(403).json({message: 'Invalid or dead token'});
        }
        req.user = user;
        next();
    });
}

app.get('/api/books', async (req, res) => {
    const books = await Book.findAll();
    return res.status(200).json(books);
});

app.get('/api/books/:bookId', async (req,res) => {
    const book = await Book.findByPk(req.params.bookId);
    if(!book){
        return res.status(404).json({message: 'No book found'});
    }
    return res.status(200).json(book);
});

app.post('/api/books', authenticateToken, async (req, res) =>{
    try {
        const { title, author, year} = req.body;
        if(!title || !author || !year) {
            return res.status(400).json({message: 'Title, author and year are required'});
        }

        const newBook = await Book.create({ title, author, year });
        return res.status(201).json({ id: newBook.id});
    } catch (error) {
        return res.status(500).json({message: 'Server error', error: error.message});
    }
});

app.delete('/api/books/:bookId', authenticateToken, async (req, res) => {
    const book = await Book.findByPk(req.params.bookId);
    if(!book){
        return res.status(404).json({message: 'No book found'});
    }

    await book.destroy();
    return res.status(200).json({message: 'Book deleted'});
});

sequelize.sync().then(() => {
    app.listen(PORT, () => {
        console.log(`Books service wokrs on http://localhost${PORT}`);
    });
});