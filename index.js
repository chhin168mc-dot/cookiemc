// index.js - Cyber Store Server
require('dotenv').config();

const express = require('express');
const path = require('path');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const fs = require('fs');
const nodemailer = require('nodemailer'); // ✅ បន្ថែម

const app = express();
const PORT = process.env.PORT || 15530;

// ==========================================
// CONFIGURATION
// ==========================================
const JWT_SECRET = process.env.JWT_SECRET || 'cyber-store-super-secret-key-2025';
const SALT_ROUNDS = 10;

// ==========================================
// ENSURE DATA DIRECTORY EXISTS
// ==========================================
const DATA_DIR = path.join(__dirname, 'dataSave');
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    console.log('✅ Created dataSave directory');
}

// ==========================================
// ADMIN DATA - adminData.json
// ==========================================
const ADMIN_DATA_FILE = path.join(DATA_DIR, 'adminData.json');

function readAdminData() {
    try {
        if (fs.existsSync(ADMIN_DATA_FILE)) {
            const data = fs.readFileSync(ADMIN_DATA_FILE, 'utf8');
            if (!data || data.trim() === '') {
                const defaultData = { products: [], capes: [], plugins: [], orders: [], players: [] };
                fs.writeFileSync(ADMIN_DATA_FILE, JSON.stringify(defaultData, null, 2), 'utf8');
                return defaultData;
            }
            return JSON.parse(data);
        }
        const defaultData = { products: [], capes: [], plugins: [], orders: [], players: [] };
        fs.writeFileSync(ADMIN_DATA_FILE, JSON.stringify(defaultData, null, 2), 'utf8');
        console.log('✅ Created adminData.json');
        return defaultData;
    } catch (error) {
        console.error('❌ Error reading admin data:', error.message);
        const defaultData = { products: [], capes: [], plugins: [], orders: [], players: [] };
        try {
            fs.writeFileSync(ADMIN_DATA_FILE, JSON.stringify(defaultData, null, 2), 'utf8');
            console.log('✅ Recreated adminData.json');
        } catch (e) {}
        return defaultData;
    }
}

function writeAdminData(data) {
    try {
        fs.writeFileSync(ADMIN_DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('❌ Error writing admin data:', error);
        return false;
    }
}

let adminDb = readAdminData();

// ==========================================
// USER DATA - loginData.json
// ==========================================
const USER_DATA_FILE = path.join(DATA_DIR, 'loginData.json');

function readUserData() {
    try {
        if (fs.existsSync(USER_DATA_FILE)) {
            const data = fs.readFileSync(USER_DATA_FILE, 'utf8');
            if (!data || data.trim() === '') {
                const defaultData = { users: [], resetCodes: {} };
                fs.writeFileSync(USER_DATA_FILE, JSON.stringify(defaultData, null, 2), 'utf8');
                return defaultData;
            }
            return JSON.parse(data);
        }
        const defaultData = { users: [], resetCodes: {} };
        fs.writeFileSync(USER_DATA_FILE, JSON.stringify(defaultData, null, 2), 'utf8');
        return defaultData;
    } catch (error) {
        console.error('❌ Error reading user data:', error.message);
        const defaultData = { users: [], resetCodes: {} };
        try {
            fs.writeFileSync(USER_DATA_FILE, JSON.stringify(defaultData, null, 2), 'utf8');
        } catch (e) {}
        return defaultData;
    }
}

function writeUserData(data) {
    try {
        fs.writeFileSync(USER_DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('❌ Error writing user data:', error);
        return false;
    }
}

let userDb = readUserData();

// ==========================================
// HELPER FUNCTIONS
// ==========================================
function getUsers() { return userDb.users || []; }
function saveUsers(users) { userDb.users = users; return writeUserData(userDb); }
function findUserByEmail(email) { return getUsers().find(u => u.email === email); }
function findUserByUsername(username) { return getUsers().find(u => u.username === username); }
function findUserById(id) { return getUsers().find(u => u.id === id); }
function getNextId() { const users = getUsers(); return users.length > 0 ? Math.max(...users.map(u => u.id || 0)) + 1 : 1; }

function getProducts() { return adminDb.products || []; }
function getCapes() { return adminDb.capes || []; }
function getPlugins() { return adminDb.plugins || []; }
function getOrders() { return adminDb.orders || []; }
function getPlayers() { return adminDb.players || []; }

function saveProducts(products) { adminDb.products = products; return writeAdminData(adminDb); }
function saveCapes(capes) { adminDb.capes = capes; return writeAdminData(adminDb); }
function savePlugins(plugins) { adminDb.plugins = plugins; return writeAdminData(adminDb); }
function saveOrders(orders) { adminDb.orders = orders; return writeAdminData(adminDb); }
function savePlayers(players) { adminDb.players = players; return writeAdminData(adminDb); }

function getNextAdminId(items) {
    return items.length > 0 ? Math.max(...items.map(i => i.id || 0)) + 1 : 1;
}

// ==========================================
// DECRYPT PASSWORD (Base64)
// ==========================================
function decryptPassword(encrypted) {
    try {
        return Buffer.from(encrypted, 'base64').toString('utf-8');
    } catch (e) {
        return encrypted;
    }
}

// ==========================================
// MIDDLEWARE
// ==========================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));
app.use('/logo', express.static(path.join(__dirname, 'logo')));
app.use('/html', express.static(path.join(__dirname, 'html')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ==========================================
// CREATE UPLOAD DIRECTORIES
// ==========================================
const uploadDir = path.join(__dirname, 'uploads', 'profiles');
const adminUploadDir = path.join(__dirname, 'uploads', 'admin');
const pluginUploadDir = path.join(__dirname, 'uploads', 'plugins');

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(adminUploadDir)) fs.mkdirSync(adminUploadDir, { recursive: true });
if (!fs.existsSync(pluginUploadDir)) fs.mkdirSync(pluginUploadDir, { recursive: true });

// ==========================================
// MULTER CONFIG
// ==========================================
const storage = multer.diskStorage({
    destination: function (req, file, cb) { cb(null, uploadDir); },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        cb(null, `profile_${req.user?.id || '0'}_${Date.now()}${ext}`);
    }
});

const adminStorage = multer.diskStorage({
    destination: function (req, file, cb) { cb(null, adminUploadDir); },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        cb(null, `admin_${Date.now()}${ext}`);
    }
});

const pluginStorage = multer.diskStorage({
    destination: function (req, file, cb) { cb(null, pluginUploadDir); },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        cb(null, `plugin_${Date.now()}${ext}`);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only images are allowed!'), false);
    }
};

const pluginFileFilter = (req, file, cb) => {
    const allowedExt = ['.jar', '.zip', '.sk', '.yml', '.json', '.properties'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExt.includes(ext) || 
        file.mimetype === 'application/octet-stream' || 
        file.mimetype === 'application/java-archive' ||
        file.mimetype === 'application/zip') {
        cb(null, true);
    } else {
        cb(new Error('Only .jar, .zip, .sk files are allowed!'), false);
    }
};

const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: fileFilter });
const adminUpload = multer({ storage: adminStorage, limits: { fileSize: 10 * 1024 * 1024 }, fileFilter: fileFilter });
const pluginUpload = multer({ storage: pluginStorage, limits: { fileSize: 25 * 1024 * 1024 }, fileFilter: pluginFileFilter });

// ==========================================
// AUTH MIDDLEWARE
// ==========================================
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ success: false, message: 'Invalid or expired token.' });
        }
        req.user = user;
        next();
    });
}

// ==========================================
// ✅ ADMIN AUTH MIDDLEWARE
// ==========================================
function adminAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, message: 'No token provided.' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ success: false, message: 'Invalid token.' });
        }

        req.user = user;
        const userData = findUserById(user.id);
        
        if (!userData) {
            return res.status(403).json({ success: false, message: 'User not found.' });
        }

        const adminEmails = [
            'admin@cyberstore.com', 
            'admin@email.com', 
            'cyberstore@gmail.com', 
            'chhin168mc@gmail.com'
        ];
        const adminUsernames = ['admin', 'Administrator', 'chhin168', 'chhin'];

        const isAdmin = adminEmails.includes(userData.email) || adminUsernames.includes(userData.username);

        if (!isAdmin) {
            return res.status(403).json({ success: false, message: 'Admin access required.' });
        }

        next();
    });
}

// ==========================================
// API - REGISTER
// ==========================================
app.post('/api/register', async (req, res) => {
    const { email, username, password } = req.body;

    if (!email || !username || !password) {
        return res.status(400).json({ success: false, message: 'Please fill in all fields!' });
    }

    if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters!' });
    }

    if (findUserByEmail(email)) {
        return res.status(400).json({ success: false, message: 'Email already registered!' });
    }

    if (findUserByUsername(username)) {
        return res.status(400).json({ success: false, message: 'Username already taken!' });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const newUser = {
        id: getNextId(),
        email,
        username,
        password: hashedPassword,
        createdAt: new Date().toISOString()
    };

    const users = getUsers();
    users.push(newUser);
    saveUsers(users);

    const players = getPlayers();
    players.push({
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        status: 'online',
        joinedAt: newUser.createdAt
    });
    savePlayers(players);

    console.log(`✅ New user registered: ${email}`);
    res.json({ success: true, message: 'Account created successfully!' });
});

// ==========================================
// API - LOGIN
// ==========================================
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Please enter email and password!' });
    }

    const decryptedPassword = decryptPassword(password);
    const user = findUserByEmail(email);

    if (!user) {
        return res.status(400).json({ success: false, message: 'Account not found!' });
    }

    const isValid = await bcrypt.compare(decryptedPassword, user.password);
    if (!isValid) {
        return res.status(400).json({ success: false, message: 'Invalid password!' });
    }

    const token = jwt.sign(
        { id: user.id, email: user.email, username: user.username },
        JWT_SECRET,
        { expiresIn: '7d' }
    );

    console.log(`✅ User logged in: ${email}`);
    res.json({
        success: true,
        message: 'Login successful!',
        token,
        user: {
            id: user.id,
            email: user.email,
            username: user.username,
            createdAt: user.createdAt
        }
    });
});

// ==========================================
// API - ME
// ==========================================
app.get('/api/me', authenticateToken, (req, res) => {
    const user = findUserById(req.user.id);
    if (!user) {
        return res.status(404).json({ success: false, message: 'User not found!' });
    }
    res.json({
        success: true,
        user: {
            id: user.id,
            email: user.email,
            username: user.username,
            createdAt: user.createdAt
        }
    });
});

// ==========================================
// API - LOGOUT
// ==========================================
app.post('/api/logout', authenticateToken, (req, res) => {
    res.json({ success: true, message: 'Logged out successfully!' });
});

// ==========================================
// PUBLIC API - PRODUCTS, CAPES, PLUGINS
// ==========================================
app.get('/api/products', (req, res) => {
    res.json({ success: true, products: getProducts(), total: getProducts().length });
});

app.get('/api/capes', (req, res) => {
    res.json({ success: true, capes: getCapes(), total: getCapes().length });
});

app.get('/api/plugins', (req, res) => {
    res.json({ success: true, plugins: getPlugins(), total: getPlugins().length });
});

// ==========================================
// ✅ TEST ADMIN ROUTE
// ==========================================
app.get('/api/admin/test', adminAuth, (req, res) => {
    res.json({
        success: true,
        message: '✅ You are authorized as Admin!',
        user: req.user
    });
});

// ==========================================
// ✅ ADMIN API - PRODUCTS
// ==========================================
app.get('/api/admin/products', adminAuth, (req, res) => {
    try {
        const products = getProducts();
        res.json({ success: true, products, total: products.length });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/admin/products', adminAuth, (req, res) => {
    try {
        const { name, price, image, description } = req.body;
        if (!name || price === undefined) {
            return res.status(400).json({ success: false, message: 'Name and price required!' });
        }

        const products = getProducts();
        const newProduct = {
            id: getNextAdminId(products),
            name,
            price: parseFloat(price),
            image: image || '',
            description: description || '',
            createdAt: new Date().toISOString()
        };
        products.push(newProduct);
        saveProducts(products);
        res.json({ success: true, message: 'Product created!', product: newProduct });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.put('/api/admin/products/:id', adminAuth, (req, res) => {
    try {
        const { name, price, image, description } = req.body;
        const products = getProducts();
        const index = products.findIndex(p => p.id == req.params.id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }
        if (name) products[index].name = name;
        if (price !== undefined) products[index].price = parseFloat(price);
        if (image !== undefined) products[index].image = image;
        if (description !== undefined) products[index].description = description;
        saveProducts(products);
        res.json({ success: true, message: 'Product updated!', product: products[index] });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.delete('/api/admin/products/:id', adminAuth, (req, res) => {
    try {
        const products = getProducts();
        const index = products.findIndex(p => p.id == req.params.id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }
        const deleted = products.splice(index, 1)[0];
        saveProducts(products);
        res.json({ success: true, message: 'Product deleted!', product: deleted });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/admin/products/:id', adminAuth, (req, res) => {
    try {
        const products = getProducts();
        const product = products.find(p => p.id == req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }
        res.json({ success: true, product });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// ✅ ADMIN API - CAPES
// ==========================================
app.get('/api/admin/capes', adminAuth, (req, res) => {
    try {
        const capes = getCapes();
        res.json({ success: true, capes, total: capes.length });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/admin/capes', adminAuth, (req, res) => {
    try {
        const { name, price, image, description } = req.body;
        if (!name || price === undefined) {
            return res.status(400).json({ success: false, message: 'Name and price required!' });
        }
        const capes = getCapes();
        const newCape = {
            id: getNextAdminId(capes),
            name,
            price: parseFloat(price),
            image: image || '',
            description: description || '',
            createdAt: new Date().toISOString()
        };
        capes.push(newCape);
        saveCapes(capes);
        res.json({ success: true, message: 'Cape created!', cape: newCape });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.put('/api/admin/capes/:id', adminAuth, (req, res) => {
    try {
        const { name, price, image, description } = req.body;
        const capes = getCapes();
        const index = capes.findIndex(c => c.id == req.params.id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'Cape not found' });
        }
        if (name) capes[index].name = name;
        if (price !== undefined) capes[index].price = parseFloat(price);
        if (image !== undefined) capes[index].image = image;
        if (description !== undefined) capes[index].description = description;
        saveCapes(capes);
        res.json({ success: true, message: 'Cape updated!', cape: capes[index] });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.delete('/api/admin/capes/:id', adminAuth, (req, res) => {
    try {
        const capes = getCapes();
        const index = capes.findIndex(c => c.id == req.params.id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'Cape not found' });
        }
        const deleted = capes.splice(index, 1)[0];
        saveCapes(capes);
        res.json({ success: true, message: 'Cape deleted!', cape: deleted });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/admin/capes/:id', adminAuth, (req, res) => {
    try {
        const capes = getCapes();
        const cape = capes.find(c => c.id == req.params.id);
        if (!cape) {
            return res.status(404).json({ success: false, message: 'Cape not found' });
        }
        res.json({ success: true, cape });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// ✅ ADMIN API - PLUGINS
// ==========================================
app.get('/api/admin/plugins', adminAuth, (req, res) => {
    try {
        const plugins = getPlugins();
        res.json({ success: true, plugins, total: plugins.length });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/admin/plugins', adminAuth, pluginUpload.single('pluginFile'), (req, res) => {
    try {
        const { name, price, isFree, image, description } = req.body;
        if (!name) {
            return res.status(400).json({ success: false, message: 'Name is required!' });
        }

        const plugins = getPlugins();
        const newPlugin = {
            id: getNextAdminId(plugins),
            name,
            price: parseFloat(price) || 0,
            isFree: isFree === 'true' || isFree === true,
            image: image || '',
            description: description || '',
            fileUrl: req.file ? `/uploads/plugins/${req.file.filename}` : '',
            fileName: req.file ? req.file.originalname : '',
            createdAt: new Date().toISOString()
        };
        plugins.push(newPlugin);
        savePlugins(plugins);
        res.json({ success: true, message: 'Plugin created!', plugin: newPlugin });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/admin/plugins/:id', adminAuth, (req, res) => {
    try {
        const plugins = getPlugins();
        const plugin = plugins.find(p => p.id == req.params.id);
        if (!plugin) {
            return res.status(404).json({ success: false, message: 'Plugin not found' });
        }
        res.json({ success: true, plugin });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.put('/api/admin/plugins/:id', adminAuth, (req, res) => {
    try {
        const { name, price, isFree, image, description } = req.body;
        const plugins = getPlugins();
        const index = plugins.findIndex(p => p.id == req.params.id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'Plugin not found' });
        }
        if (name) plugins[index].name = name;
        if (price !== undefined) plugins[index].price = parseFloat(price);
        if (isFree !== undefined) plugins[index].isFree = isFree;
        if (image !== undefined) plugins[index].image = image;
        if (description !== undefined) plugins[index].description = description;
        savePlugins(plugins);
        res.json({ success: true, message: 'Plugin updated!', plugin: plugins[index] });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.delete('/api/admin/plugins/:id', adminAuth, (req, res) => {
    try {
        const plugins = getPlugins();
        const index = plugins.findIndex(p => p.id == req.params.id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'Plugin not found' });
        }
        const deleted = plugins.splice(index, 1)[0];
        if (deleted.fileUrl) {
            const filePath = path.join(__dirname, deleted.fileUrl);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
        savePlugins(plugins);
        res.json({ success: true, message: 'Plugin deleted!', plugin: deleted });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// ✅ ADMIN API - ORDERS
// ==========================================
app.get('/api/admin/orders', adminAuth, (req, res) => {
    try {
        const orders = getOrders();
        res.json({ success: true, orders, total: orders.length });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.put('/api/admin/orders/:id', adminAuth, (req, res) => {
    try {
        const { status } = req.body;
        const orders = getOrders();
        const index = orders.findIndex(o => o.id == req.params.id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }
        if (status) orders[index].status = status;
        saveOrders(orders);
        res.json({ success: true, message: 'Order updated!', order: orders[index] });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.delete('/api/admin/orders/:id', adminAuth, (req, res) => {
    try {
        const orders = getOrders();
        const index = orders.findIndex(o => o.id == req.params.id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }
        const deleted = orders.splice(index, 1)[0];
        saveOrders(orders);
        res.json({ success: true, message: 'Order deleted!', order: deleted });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// ✅ ADMIN API - STATS
// ==========================================
app.get('/api/admin/stats', adminAuth, (req, res) => {
    try {
        const users = getUsers();
        const products = getProducts();
        const capes = getCapes();
        const plugins = getPlugins();
        const orders = getOrders();
        const players = getPlayers();

        res.json({
            success: true,
            stats: {
                totalUsers: users.length,
                totalProducts: products.length,
                totalCapes: capes.length,
                totalPlugins: plugins.length,
                totalOrders: orders.length,
                totalPlayers: players.length
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// ADMIN UPLOAD IMAGE
// ==========================================
app.post('/api/admin/upload', adminAuth, adminUpload.single('image'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No image uploaded!' });
        }
        const imageUrl = `/uploads/admin/${req.file.filename}`;
        res.json({ success: true, message: 'Image uploaded!', imageUrl });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// API - GET ALL USERS
// ==========================================
app.get('/api/users', (req, res) => {
    const users = getUsers();
    res.json({ success: true, users: users.map(u => ({ id: u.id, email: u.email, username: u.username, createdAt: u.createdAt })) });
});

// ==========================================
// SMTP CONFIG (Gmail)
// ==========================================
const SMTP_FILE = path.join(DATA_DIR, 'smtpConfig.json');

function readSmtpConfig() {
    try {
        if (fs.existsSync(SMTP_FILE)) {
            const data = fs.readFileSync(SMTP_FILE, 'utf8');
            return data.trim() ? JSON.parse(data) : { email: '', password: '', service: 'gmail' };
        }
        return { email: '', password: '', service: 'gmail' };
    } catch (error) {
        console.error('❌ Error reading SMTP config:', error.message);
        return { email: '', password: '', service: 'gmail' };
    }
}

function writeSmtpConfig(config) {
    try {
        fs.writeFileSync(SMTP_FILE, JSON.stringify(config, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('❌ Error writing SMTP config:', error.message);
        return false;
    }
}

let smtpConfig = readSmtpConfig();

function createTransporter() {
    if (!smtpConfig.email || !smtpConfig.password) {
        return null;
    }
    return nodemailer.createTransporter({
        service: smtpConfig.service || 'gmail',
        auth: {
            user: smtpConfig.email,
            pass: smtpConfig.password
        }
    });
}

// GET SMTP config (without password)
app.get('/api/admin/smtp', adminAuth, (req, res) => {
    try {
        const config = {
            email: smtpConfig.email,
            service: smtpConfig.service || 'gmail',
            hasPassword: !!smtpConfig.password
        };
        res.json({ success: true, config });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// UPDATE SMTP config
app.post('/api/admin/smtp', adminAuth, (req, res) => {
    try {
        const { email, password, service } = req.body;
        if (!email) {
            return res.status(400).json({ success: false, message: 'Email is required!' });
        }
        const newConfig = {
            email: email.trim(),
            password: password || smtpConfig.password,
            service: service || 'gmail'
        };
        if (writeSmtpConfig(newConfig)) {
            smtpConfig = newConfig;
            res.json({ success: true, message: 'SMTP configuration saved!' });
        } else {
            res.status(500).json({ success: false, message: 'Failed to save configuration' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// TEST SMTP (send test email)
app.post('/api/admin/smtp/test', adminAuth, async (req, res) => {
    try {
        const { to } = req.body;
        if (!to) {
            return res.status(400).json({ success: false, message: 'Recipient email is required!' });
        }
        const transporter = createTransporter();
        if (!transporter) {
            return res.status(400).json({ success: false, message: 'SMTP not configured! Please set Gmail and password first.' });
        }
        const info = await transporter.sendMail({
            from: smtpConfig.email,
            to: to,
            subject: '✅ Cyber Store - SMTP Test',
            html: `
                <h2>SMTP Configuration Test</h2>
                <p>This is a test email from Cyber Store Server.</p>
                <p>If you receive this, your Gmail SMTP settings are correct!</p>
                <p><small>Sent at: ${new Date().toLocaleString()}</small></p>
            `
        });
        res.json({ success: true, message: 'Test email sent successfully!', info });
    } catch (error) {
        console.error('❌ SMTP test error:', error);
        res.status(500).json({ success: false, message: 'Failed to send test email: ' + error.message });
    }
});

// ==========================================
// HTML ROUTES
// ==========================================
app.get('/', (req, res) => { res.sendFile(path.join(__dirname, 'html', 'index.html')); });
app.get('/index', (req, res) => { res.sendFile(path.join(__dirname, 'html', 'index.html')); });
app.get('/login', (req, res) => { res.sendFile(path.join(__dirname, 'html', 'login.html')); });
app.get('/profile', (req, res) => { res.sendFile(path.join(__dirname, 'html', 'profile.html')); });
app.get('/prod', (req, res) => { res.sendFile(path.join(__dirname, 'html', 'prod.html')); });
app.get('/cape', (req, res) => { res.sendFile(path.join(__dirname, 'html', 'cape.html')); });
app.get('/plugins', (req, res) => { res.sendFile(path.join(__dirname, 'html', 'plugins.html')); });
app.get('/admin', (req, res) => { res.sendFile(path.join(__dirname, 'html', 'admin.html')); });

// ==========================================
// 404 HANDLER
// ==========================================
app.use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, 'html', '404.html'));
});

// ==========================================
// ERROR HANDLER
// ==========================================
app.use((err, req, res, next) => {
    console.error('❌ Error:', err.stack);
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: 'Something broke!' });
});

// ==========================================
// START SERVER
// ==========================================
app.listen(PORT, () => {
    const users = getUsers();
    const products = getProducts();
    const capes = getCapes();
    const plugins = getPlugins();
    const orders = getOrders();
    const players = getPlayers();
    
    console.log('═══════════════════════════════════════');
    console.log('  🚀 CYBER STORE SERVER STARTED');
    console.log('═══════════════════════════════════════');
    console.log(`  📍 Local:    http://localhost:${PORT}`);
    console.log(`  📄 Admin Data: ${ADMIN_DATA_FILE}`);
    console.log('───────────────────────────────────────');
    console.log('  📊 ADMIN STATS:');
    console.log(`  👥 Users:     ${users.length}`);
    console.log(`  📦 Products:  ${products.length}`);
    console.log(`  🧢 Capes:     ${capes.length}`);
    console.log(`  🔌 Plugins:   ${plugins.length}`);
    console.log(`  📋 Orders:    ${orders.length}`);
    console.log(`  🎮 Players:   ${players.length}`);
    console.log('───────────────────────────────────────');
    console.log('  🔐 Password encryption: ✅ Enabled (Base64)');
    console.log('  📧 SMTP Config: ' + (smtpConfig.email ? '✅ Configured' : '⚠️ Not set'));
    console.log('  Press Ctrl+C to stop');
    console.log('═══════════════════════════════════════');
});