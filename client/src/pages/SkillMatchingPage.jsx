import { API_BASE_URL, getProfilePicUrl } from '../config/api';
// src/pages/SkillMatchingPage.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/navbar/Navbar';
import Background from "../components/background/Background";
import "../components/background/Background.css";
import { FaPaperPlane, FaSearch } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Footer from "../components/footer/Footer";

const SkillMatchingPage = () => {
  const navigate = useNavigate();

  // Skill Matching State
  const [matches, setMatches] = useState([]);
  const [ratings, setRatings] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [sessionDetails, setSessionDetails] = useState({});
  const [errorMessages, setErrorMessages] = useState({});
  
  // Upcoming Sessions
  const [upcomingSessions, setUpcomingSessions] = useState([]);

  // Google Meet
  const [meetLink, setMeetLink] = useState("https://meet.google.com/xyz-abc-pqr");

  // Fetch Matches
  useEffect(() => {
    const fetchMatches = async () => {
      const token = localStorage.getItem('token');
      const user = localStorage.getItem('user');

      if (!token || !user) {
        navigate('/login');
        return;
      }

      try {
        const response = await axios.get(`${API_BASE_URL}/api/matches`, {
          headers: { 'x-auth-token': token },
        });
        setMatches(response.data);

        // Fetch Ratings
        const ratingsPromises = response.data.map(async (match) => {
          const userId = match.user._id;
          const ratingResponse = await axios.get(`${API_BASE_URL}/api/sessions/ratings/${userId}`, {
            headers: { 'x-auth-token': token },
          });
          return { userId, averageRating: ratingResponse.data.averageRating };
        });
        const ratingsData = await Promise.all(ratingsPromises);
        const ratingsMap = ratingsData.reduce((acc, { userId, averageRating }) => {
          acc[userId] = averageRating;
          return acc;
        }, {});
        setRatings(ratingsMap);

      } catch (err) {
        console.error('Error fetching matches:', err);
      }
    };

    fetchMatches();
  }, [navigate]);

  // Fetch Upcoming Sessions
  useEffect(() => {
    const fetchUpcomingSessions = async () => {
      const token = localStorage.getItem('token');
      try {
        const res = await axios.get(`${API_BASE_URL}/api/sessions/upcoming`, {
          headers: { 'x-auth-token': token },
        });
        setUpcomingSessions(res.data);
      } catch (err) {
        console.error('Error fetching upcoming sessions:', err);
      }
    };
    fetchUpcomingSessions();
  }, []);

  // Send Session Request
  const sendSessionRequest = async (userId) => {
    const token = localStorage.getItem('token');
    const { date, time } = sessionDetails[userId] || {};
    const skill = matches.find(match => match.user._id === userId)?.teachSkill;

    const newErrorMessages = { ...errorMessages };
    newErrorMessages[userId] = {};

    // Date validation
    if (!date) newErrorMessages[userId].date = 'Please select a date';
    else {
      const today = new Date();
      const selectedDate = new Date(date + "T00:00:00");
      if (selectedDate < today.setHours(0, 0, 0, 0)) newErrorMessages[userId].date = 'Selected date is in the past';
    }

    // Time validation
    if (!time) newErrorMessages[userId].time = 'Please select a time';
    else {
      const today = new Date();
      const selectedDate = new Date(date + "T00:00:00");
      if (selectedDate.getTime() === today.setHours(0, 0, 0, 0) && new Date(`${date}T${time}`).getTime() < Date.now()) {
        newErrorMessages[userId].time = 'Selected time is in the past';
      }
    }

    setErrorMessages(newErrorMessages);
    if (newErrorMessages[userId]?.date || newErrorMessages[userId]?.time) return;

    try {
      await axios.post(
        `${API_BASE_URL}/api/sessions/request`,
        { userId2: userId, sessionDate: date, sessionTime: time, skill },
        { headers: { 'x-auth-token': token } }
      );

      await axios.post(
        `${API_BASE_URL}/api/notifications/send`,
        {
          userId,
          message: `You have a new session request for ${skill} on ${date} at ${time}`,
          type: 'session_request',
        },
        { headers: { 'x-auth-token': token } }
      );

      toast.success('Session request sent successfully!', {
        autoClose: 2000,
        style: { background: 'linear-gradient(to right bottom, #3b82f6, #2563eb)', color: '#fff', fontWeight: 'bold', borderRadius: '8px' },
        icon: false,
      });

    } catch (err) {
      console.error('Error sending session request:', err);
      toast.error('Error sending session request. Please try again.');
    }
  };

  // Google Meet
  const handleGoogleMeet = () => {
    if (!meetLink) return;
    window.open(meetLink, "_blank");
  };

  return (
    <div className="min-h-screen relative">
      <Background />
      <div className="relative z-10">
        <Navbar />
        <div className="container mx-auto px-4 md:px-8 py-10">

          <h1 className="text-4xl font-bold text-center text-white mb-4">Skill Matching</h1>
          <p className="text-center text-white mb-6 max-w-2xl mx-auto font-semibold italic">
            Browse your matches and schedule a session to share your skills.
          </p>

          {/* Search Bar */}
          <div className="relative max-w-md mx-auto mb-10">
            <input
              type="text"
              placeholder="Search by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-3 pl-12 pr-4 rounded-xl bg-white/10 text-white placeholder-white text-italics backdrop-blur-md border border-white/30 focus:outline-none focus:ring-2 focus:ring-[#4361ee] shadow-lg"
            />
            <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-blue-700" />
          </div>

          {/* Matches */}
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 mb-10">
            {matches.length > 0 ? matches
              .filter(match => match.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                               match.teachSkill.toLowerCase().includes(searchQuery.toLowerCase()))
              .map(match => (
                <div key={match.user._id} className="bg-gradient-to-br from-blue-400 via-blue-300 to-blue-200 rounded-2xl shadow-lg p-6 flex flex-col justify-between">
                  <div className="flex items-center gap-4 mb-4">
                    <img
                      className="w-14 h-14 rounded-full border border-white/20"
                      src={match.user?.profilePicture ? getProfilePicUrl(match.user?.profilePicture) : '/default-avatar.svg'}
                      alt="Avatar"
                    />
                    <div className="w-full">
                      <div className="flex justify-between">
                        <h3 className="text-lg font-bold text-white">{match.user.name}</h3>
                        <p className="text-base text-white font-extrabold uppercase">{match.teachSkill}</p>
                      </div>
                      <div className="flex justify-between mt-1">
                        <p className="text-sm text-white opacity-80">{match.user.status || ''}</p>
                        <p className="text-sm text-yellow-300 font-semibold">{ratings[match.user._id] || 'N/A'} 🌟</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm font-medium text-indigo-100">
                    <label className="block">
                      Date:
                      <input
                        type="date"
                        value={sessionDetails[match.user._id]?.date || ''}
                        onChange={e => setSessionDetails(prev => ({
                          ...prev,
                          [match.user._id]: { ...prev[match.user._id], date: e.target.value }
                        }))}
                        className="w-full mt-1 px-4 py-2 bg-white/20 text-white placeholder-white/70 border border-white/30 rounded-lg backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-[#4361ee]"
                      />
                      {errorMessages[match.user._id]?.date && <p className="text-red-500 text-xs">{errorMessages[match.user._id].date}</p>}
                    </label>
                    <label className="block">
                      Time:
                      <input
                        type="time"
                        value={sessionDetails[match.user._id]?.time || ''}
                        onChange={e => setSessionDetails(prev => ({
                          ...prev,
                          [match.user._id]: { ...prev[match.user._id], time: e.target.value }
                        }))}
                        className="w-full mt-1 px-4 py-2 bg-white/20 text-white placeholder-white/70 border border-white/30 rounded-lg backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-[#4361ee]"
                      />
                      {errorMessages[match.user._id]?.time && <p className="text-red-500 text-xs">{errorMessages[match.user._id].time}</p>}
                    </label>
                  </div>

                  <div className="mt-4 space-y-2">
                    <button
                      onClick={() => sendSessionRequest(match.user._id)}
                      className="flex items-center justify-center gap-2 w-full py-2 bg-white text-[#4361ee] border border-[#4361ee] hover:bg-[#f0f0f0] rounded-xl font-semibold"
                    >
                      <FaPaperPlane /> Send Session Request
                    </button>
                    <button
                      onClick={handleGoogleMeet}
                      className="flex items-center justify-center gap-2 w-full py-2 bg-green-500 text-white border border-green-600 hover:bg-green-600 rounded-xl font-semibold"
                    >
                      Join Google Meet
                    </button>
                  </div>
                </div>
              )) : <div className="text-center text-white font-bold">No Matches Found</div>}
          </div>

          {/* Upcoming Sessions */}
          <div className="upcoming-sessions">
            <h2 className="text-xl font-bold text-white mb-4">Upcoming Sessions</h2>
            {upcomingSessions.length > 0 ? upcomingSessions.map(session => (
              <div key={session._id} className="bg-white/20 rounded-lg p-4 mb-2 text-white">
                <p><strong>Skill:</strong> {session.skill}</p>
                <p><strong>With:</strong> {session.user2.name}</p>
                <p><strong>Date:</strong> {session.sessionDate}</p>
                <p><strong>Time:</strong> {session.sessionTime}</p>
                <p><strong>Status:</strong> {session.status || 'Accepted'}</p>
              </div>
            )) : <p className="text-white">No upcoming sessions</p>}
          </div>

          <ToastContainer />
        </div>
      </div>
     {/* <Footer />*/}
    </div>
  );
};

export default SkillMatchingPage;