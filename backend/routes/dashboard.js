const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');

// @route   GET /api/dashboard
// @desc    Get dashboard stats
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const now = new Date();
    let taskFilter = {};
    let projectFilter = {};

    if (req.user.role === 'member') {
      taskFilter.assignedTo = req.user._id;
      projectFilter.members = req.user._id;
    } else {
      // Admin sees all tasks in projects they own
      const ownedProjects = await Project.find({ owner: req.user._id }).select('_id');
      const projectIds = ownedProjects.map(p => p._id);
      taskFilter.project = { $in: projectIds };
      projectFilter.owner = req.user._id;
    }

    const [totalTasks, todoTasks, inProgressTasks, doneTasks, overdueTasks, totalProjects] =
      await Promise.all([
        Task.countDocuments(taskFilter),
        Task.countDocuments({ ...taskFilter, status: 'todo' }),
        Task.countDocuments({ ...taskFilter, status: 'in-progress' }),
        Task.countDocuments({ ...taskFilter, status: 'done' }),
        Task.countDocuments({
          ...taskFilter,
          status: { $ne: 'done' },
          dueDate: { $lt: now, $ne: null }
        }),
        Project.countDocuments(projectFilter)
      ]);

    // Recent tasks
    const recentTasks = await Task.find(taskFilter)
      .populate('project', 'name')
      .populate('assignedTo', 'name email')
      .sort({ updatedAt: -1 })
      .limit(10);

    const recentTasksWithOverdue = recentTasks.map(t => t.toJSON());

    res.json({
      stats: {
        totalTasks,
        todoTasks,
        inProgressTasks,
        doneTasks,
        overdueTasks,
        totalProjects
      },
      recentTasks: recentTasksWithOverdue
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
