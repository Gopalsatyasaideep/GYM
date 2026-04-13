const mongoose = require('mongoose');

const workoutLogSchema = new mongoose.Schema({
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, default: Date.now },
  type: { type: String, enum: ['strength', 'cardio', 'flexibility', 'hiit', 'custom'], required: true },
  exercises: [{
    name: { type: String, required: true },
    sets: { type: Number },
    reps: { type: Number },
    weight: { type: Number }, // kg
    duration: { type: Number }, // minutes
    distance: { type: Number }, // km
    notes: { type: String },
  }],
  totalDuration: { type: Number }, // minutes
  caloriesBurned: { type: Number },
  notes: { type: String },
  trainerAssisted: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('WorkoutLog', workoutLogSchema);
