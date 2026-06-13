const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Farmer } = require('../models');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'agri_smart_management_secret_key_123!';

exports.register = async (req, res) => {
  try {
    const { name, location, phone, email, password } = req.body;

    if (!name || !location || !phone || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    // Check if farmer already exists
    const existingFarmer = await Farmer.findOne({ where: { email } });
    if (existingFarmer) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create farmer
    const newFarmer = await Farmer.create({
      name,
      location,
      phone,
      email,
      password: hashedPassword
    });

    // Generate JWT
    const token = jwt.sign(
      { farmer_id: newFarmer.farmer_id, email: newFarmer.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'Farmer registered successfully',
      token,
      farmer: {
        farmer_id: newFarmer.farmer_id,
        name: newFarmer.name,
        email: newFarmer.email
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error during registration.' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    // Find farmer
    const farmer = await Farmer.findOne({ where: { email } });
    if (!farmer) {
      return res.status(400).json({ error: 'Invalid credentials.' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, farmer.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials.' });
    }

    // Generate JWT
    const token = jwt.sign(
      { farmer_id: farmer.farmer_id, email: farmer.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      farmer: {
        farmer_id: farmer.farmer_id,
        name: farmer.name,
        email: farmer.email
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login.' });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const farmer = await Farmer.findByPk(req.user.farmer_id, {
      attributes: ['farmer_id', 'name', 'location', 'phone', 'email']
    });

    if (!farmer) {
      return res.status(404).json({ error: 'Farmer profile not found.' });
    }

    res.json(farmer);
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Server error fetching profile.' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, location, phone } = req.body;

    if (!name || !location || !phone) {
      return res.status(400).json({ error: 'Name, location and phone are required.' });
    }

    const farmer = await Farmer.findByPk(req.user.farmer_id);
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer profile not found.' });
    }

    await farmer.update({ name, location, phone });
    res.json({ message: 'Profile updated successfully', farmer: { name, location, phone, email: farmer.email, farmer_id: farmer.farmer_id } });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Server error updating profile.' });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const farmers = await Farmer.findAll({
      attributes: ['farmer_id', 'name', 'location', 'phone', 'email']
    });
    res.json(farmers);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Server error fetching users.' });
  }
};

exports.createUserManually = async (req, res) => {
  try {
    const { name, location, phone, email, password } = req.body;

    if (!name || !location || !phone || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    const existingFarmer = await Farmer.findOne({ where: { email } });
    if (existingFarmer) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newFarmer = await Farmer.create({
      name,
      location,
      phone,
      email,
      password: hashedPassword
    });

    res.status(201).json({
      message: 'User created successfully',
      farmer: {
        farmer_id: newFarmer.farmer_id,
        name: newFarmer.name,
        location: newFarmer.location,
        phone: newFarmer.phone,
        email: newFarmer.email
      }
    });
  } catch (error) {
    console.error('Error manually creating user:', error);
    res.status(500).json({ error: 'Server error during user creation.' });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, location, phone, email, password } = req.body;

    if (!name || !location || !phone || !email) {
      return res.status(400).json({ error: 'Name, location, phone and email are required.' });
    }

    const farmer = await Farmer.findByPk(id);
    if (!farmer) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (email !== farmer.email) {
      const existingFarmer = await Farmer.findOne({ where: { email } });
      if (existingFarmer) {
        return res.status(400).json({ error: 'Email already registered.' });
      }
    }

    const updates = { name, location, phone, email };
    if (password) {
      const salt = await bcrypt.genSalt(10);
      updates.password = await bcrypt.hash(password, salt);
    }

    await farmer.update(updates);

    res.json({
      message: 'User updated successfully',
      farmer: {
        farmer_id: farmer.farmer_id,
        name: farmer.name,
        location: farmer.location,
        phone: farmer.phone,
        email: farmer.email
      }
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Server error during user update.' });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (parseInt(id) === req.user.farmer_id) {
      return res.status(400).json({ error: 'Cannot delete the currently logged-in user.' });
    }

    const farmer = await Farmer.findByPk(id);
    if (!farmer) {
      return res.status(404).json({ error: 'User not found.' });
    }

    await farmer.destroy();
    res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Server error deleting user.' });
  }
};
