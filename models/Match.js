const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  matchId: { type: String, required: true, unique: true },
  turfId: { type: mongoose.Schema.Types.ObjectId, ref: 'Turf' },
  turfName: { type: String },
  
  // ટીમની વિગતો
  teamA: {
    name: { type: String, default: 'Team A' },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    overs: { type: Number, default: 0 },
  },
  teamB: {
    name: { type: String, default: 'Team B' },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    overs: { type: Number, default: 0 },
  },
  
  // મેચ સેટિંગ્સ
  totalOvers: { type: Number, default: 6 },
  currentInnings: { type: Number, default: 1 }, // 1 = પહેલી ઇનિંગ્સ, 2 = બીજી
  battingTeam: { type: String, enum: ['A', 'B'], default: 'A' },
  tossWinner: { type: String, enum: ['A', 'B'], default: 'A' },
  
  // બોલ-બાય-બોલ ઇતિહાસ
  balls: [{
    over: Number,
    ballNumber: Number,
    batsman: String,
    bowler: String,
    runs: Number,
    isWicket: Boolean,
    isExtra: Boolean,
    extraType: String, // 'wide', 'no-ball', 'bye', 'leg-bye'
  }],
  
  status: { 
    type: String, 
    enum: ['live', 'completed', 'abandoned'], 
    default: 'live' 
  },
  
  winner: { type: String, default: null },
  result: { type: String, default: null }, // "Team A won by 10 runs"
  
  createdAt: { type: Date, default: Date.now },
  completedAt: { type: Date },
});

module.exports = mongoose.model('Match', matchSchema);