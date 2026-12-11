const express = require('express');
const router = express.Router();
const Match = require('../models/Match');
const Turf = require('../models/Turf');

// 1. નવી મેચ શરૂ કરવા માટે
router.post('/start', async (req, res) => {
  try {
    const { turfId, teamA, teamB, totalOvers, tossWinner, battingTeam } = req.body;
    
    const turf = await Turf.findById(turfId);
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    const matchId = 'MATCH-' + Math.floor(100000 + Math.random() * 900000);
    
    const newMatch = await Match.create({
      matchId,
      turfId,
      turfName: turf.name,
      teamA: { name: teamA || 'Team A', runs: 0, wickets: 0, balls: 0, overs: 0 },
      teamB: { name: teamB || 'Team B', runs: 0, wickets: 0, balls: 0, overs: 0 },
      totalOvers: totalOvers || 6,
      tossWinner: tossWinner || 'A',
      battingTeam: battingTeam || 'A',
      status: 'live',
    });
    
    res.status(201).json({ message: 'Match started successfully', match: newMatch });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. ચાલુ મેચનો સ્કોર જોવા માટે
router.get('/:matchId', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId });
    if (!match) return res.status(404).json({ message: 'Match not found' });
    res.json({ data: match });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. બોલ નાખવા (રન, વિકેટ, એક્સ્ટ્રા)
router.put('/:matchId/ball', async (req, res) => {
  try {
    const { batsman, bowler, runs, isWicket, isExtra, extraType } = req.body;
    const match = await Match.findOne({ matchId: req.params.matchId });
    if (!match) return res.status(404).json({ message: 'Match not found' });

    const currentTeam = match.battingTeam === 'A' ? 'teamA' : 'teamB';
    const team = match[currentTeam];

    // બોલની વિગત સેવ કરો
    match.balls.push({
      over: team.overs,
      ballNumber: team.balls + 1,
      batsman: batsman || 'Batsman',
      bowler: bowler || 'Bowler',
      runs: runs || 0,
      isWicket: isWicket || false,
      isExtra: isExtra || false,
      extraType: extraType || null,
    });

    // સ્કોર અપડેટ કરો
    team.runs += runs || 0;
    if (isWicket) team.wickets += 1;
    
    // એક્સ્ટ્રા ના હોય તો જ બોલ ગણો
    if (!isExtra) {
      team.balls += 1;
      if (team.balls >= 6) {
        team.overs += 1;
        team.balls = 0;
      }
    }

    // મેચ પૂરી થઈ ગઈ છે કે નહીં ચેક કરો
    if (team.overs >= match.totalOvers || team.wickets >= 10) {
      if (match.currentInnings === 1) {
        // પહેલી ઇનિંગ્સ પૂરી - બીજી શરૂ કરો
        match.currentInnings = 2;
        match.battingTeam = match.battingTeam === 'A' ? 'B' : 'A';
      } else {
        // બીજી ઇનિંગ્સ પૂરી - મેચ પૂરી
        match.status = 'completed';
        match.completedAt = new Date();
        
        // વિજેતા નક્કી કરો
        if (match.teamA.runs > match.teamB.runs) {
          match.winner = match.teamA.name;
          match.result = `${match.teamA.name} won by ${match.teamA.runs - match.teamB.runs} runs`;
        } else if (match.teamB.runs > match.teamA.runs) {
          match.winner = match.teamB.name;
          match.result = `${match.teamB.name} won by ${10 - match.teamB.wickets} wickets`;
        } else {
          match.result = 'Match Tied';
        }
      }
    }

    await match.save();
    res.json({ message: 'Ball recorded', match });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 4. છેલ્લો બોલ અન્ડો કરવા માટે
router.put('/:matchId/undo', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId });
    if (!match) return res.status(404).json({ message: 'Match not found' });

    const lastBall = match.balls.pop();
    if (!lastBall) return res.status(400).json({ message: 'No ball to undo' });

    const currentTeam = match.battingTeam === 'A' ? 'teamA' : 'teamB';
    const team = match[currentTeam];

    team.runs -= lastBall.runs;
    if (lastBall.isWicket) team.wickets -= 1;
    if (!lastBall.isExtra) {
      if (team.balls === 0 && team.overs > 0) {
        team.overs -= 1;
        team.balls = 5;
      } else {
        team.balls -= 1;
      }
    }

    await match.save();
    res.json({ message: 'Undo successful', match });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Owner ના ટર્ફની બધી મેચ જોવા માટે
router.get('/owner/:ownerId', async (req, res) => {
    try {
      const turfs = await Turf.find({ ownerId: req.params.ownerId });
      const turfIds = turfs.map(t => t._id);
  
      const matches = await Match.find({ turfId: { $in: turfIds } })
        .sort({ createdAt: -1 });
  
      res.json({ data: matches, turfs });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  });

// 5. બધી મેચ જોવા માટે (એડમિન માટે)
router.get('/', async (req, res) => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });
    res.json({ data: matches });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;