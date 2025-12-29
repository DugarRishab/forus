import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { ToDo, User } from '../models/index.js';
import { notifyPartner } from '../services/pushService.js';

const router = express.Router();

// Get all todos
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { completed, assignedTo } = req.query;
  
  const user = await User.findById(req.userId);
  const userIds = user.partnerId ? [req.userId, user.partnerId] : [req.userId];
  
  const query = { 
    $or: [
      { createdBy: { $in: userIds } },
      { assignedTo: { $in: userIds } }
    ]
  };
  
  if (completed === 'true') {
    query.completedAt = { $ne: null };
  } else if (completed === 'false') {
    query.completedAt = null;
  }
  
  if (assignedTo === 'me') {
    query.assignedTo = req.userId;
  }
  
  const todos = await ToDo.find(query)
    .populate('createdBy', 'name avatar')
    .populate('assignedTo', 'name avatar')
    .populate('completedBy', 'name avatar')
    .sort({ order: 1, createdAt: -1 });
  
  res.json(todos.map(todo => ({
    id: todo._id,
    title: todo.title,
    description: todo.description,
    assignedTo: todo.assignedTo.map(u => ({
      id: u._id,
      name: u.name,
      avatar: u.avatar
    })),
    completed: !!todo.completedAt,
    completedAt: todo.completedAt,
    completedBy: todo.completedBy ? {
      id: todo.completedBy._id,
      name: todo.completedBy.name
    } : null,
    dueDate: todo.dueDate,
    priority: todo.priority,
    category: todo.category,
    createdBy: {
      id: todo.createdBy._id,
      name: todo.createdBy.name
    },
    createdAt: todo.createdAt
  })));
}));

// Create todo
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { title, description, assignedTo, dueDate, priority, category } = req.body;
  
  if (!title) {
    return res.status(400).json({ error: 'Title required' });
  }
  
  const user = await User.findById(req.userId);
  
  // Default assign to both users
  let assignees = [req.userId];
  if (user.partnerId && (!assignedTo || assignedTo.length === 0)) {
    assignees.push(user.partnerId);
  } else if (assignedTo) {
    assignees = assignedTo;
  }
  
  const todo = await ToDo.create({
    createdBy: req.userId,
    title,
    description,
    assignedTo: assignees,
    dueDate: dueDate ? new Date(dueDate) : null,
    priority: priority || 1,
    category: category || 'general'
  });
  
  // Notify partner
  await notifyPartner(req.userId, {
    title: '✅ New To-Do',
    body: title,
    url: '/todos',
    data: { type: 'todo', todoId: todo._id.toString() }
  });
  
  // Emit socket event
  if (req.app.get('io') && user.partnerId) {
    req.app.get('io').to(`user:${user.partnerId}`).emit('todo:update', {
      action: 'created',
      todo: { id: todo._id, title: todo.title }
    });
  }
  
  res.status(201).json({
    id: todo._id,
    title: todo.title,
    priority: todo.priority,
    createdAt: todo.createdAt
  });
}));

// Update todo
router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const { title, description, assignedTo, dueDate, priority, category, order } = req.body;
  
  const todo = await ToDo.findById(req.params.id);
  
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  
  if (title !== undefined) todo.title = title;
  if (description !== undefined) todo.description = description;
  if (assignedTo !== undefined) todo.assignedTo = assignedTo;
  if (dueDate !== undefined) todo.dueDate = dueDate ? new Date(dueDate) : null;
  if (priority !== undefined) todo.priority = priority;
  if (category !== undefined) todo.category = category;
  if (order !== undefined) todo.order = order;
  
  await todo.save();
  
  // Emit to partner
  const user = await User.findById(req.userId);
  if (req.app.get('io') && user.partnerId) {
    req.app.get('io').to(`user:${user.partnerId}`).emit('todo:update', {
      action: 'updated',
      todo: { id: todo._id, title: todo.title }
    });
  }
  
  res.json({ success: true, todo });
}));

// Complete todo
router.post('/:id/complete', authenticate, asyncHandler(async (req, res) => {
  const todo = await ToDo.findById(req.params.id);
  
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  
  todo.completedAt = todo.completedAt ? null : new Date(); // Toggle
  todo.completedBy = todo.completedAt ? req.userId : null;
  await todo.save();
  
  // Notify partner
  if (todo.completedAt) {
    await notifyPartner(req.userId, {
      title: '✅ Todo Completed!',
      body: todo.title,
      url: '/todos',
      data: { type: 'todo_complete', todoId: todo._id.toString() }
    });
  }
  
  // Emit to partner
  const user = await User.findById(req.userId);
  if (req.app.get('io') && user.partnerId) {
    req.app.get('io').to(`user:${user.partnerId}`).emit('todo:update', {
      action: todo.completedAt ? 'completed' : 'uncompleted',
      todo: { id: todo._id, title: todo.title }
    });
  }
  
  res.json({ 
    success: true, 
    completed: !!todo.completedAt 
  });
}));

// Delete todo
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const todo = await ToDo.findOneAndDelete({
    _id: req.params.id,
    createdBy: req.userId
  });
  
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  
  res.json({ success: true });
}));

export default router;
