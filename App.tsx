import React, { useState, useRef, useEffect } from 'react';
import HeartCanvas from './components/HeartCanvas';
import { generateCosmicPoem } from './services/geminiService';
import { HandState } from './types';

const App: React.FC = () => {
  const [started, setStarted] = useState(false);
  const [name, setName] = useState('');
  const [poem, setPoem] = useState('');
  const [isReading, setIsReading] = useState(false);
  const [revealName, setRevealName] = useState(false);
  const [loadingPoem, setLoadingPoem] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Audio context for background hum (optional, keeping minimal for browser policies)
  // Logic: User enters name -> Clicks start -> Camera On -> Gestures Active

  const handleStart = async () => {
    if (!name.trim()) return alert("Please enter the name of your beloved.");
    try {
      // Request camera access early to handle permission prompt
      await navigator.mediaDevices.getUserMedia({ video: true });
      setStarted(true);
    } catch (e) {
      alert("Camera access is required for the magic to work.");
      console.error(e);
    }
  };

  const speakPoem = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = 1.0;
      utterance.rate = 0.9;
      // Try to find a soft English voice
      const voices = window.speechSynthesis.getVoices();
      const softVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha'));
      if (softVoice) utterance.voice = softVoice;
      
      window.speechSynthesis.speak(utterance);
      setIsReading(true);
      utterance.onend = () => setIsReading(false);
    }
  };

  const handleHeartFormed = () => {
    if (!revealName) {
      setRevealName(true);
      // Play a subtle sound or visual cue could go here
    }
  };

  const handleReadStars = async () => {
    setLoadingPoem(true);
    const text = await generateCosmicPoem(name);
    setPoem(text);
    setLoadingPoem(false);
    speakPoem(text);
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden text-white select-none">
      
      {/* Hidden Video for MediaPipe */}
      <video ref={videoRef} className="hidden" playsInline autoPlay muted />

      {/* Particle Canvas Layer */}
      {started && (
        <HeartCanvas 
          isActive={started} 
          videoRef={videoRef} 
          onHeartFormed={handleHeartFormed}
          onStateChange={(state) => {
            // Optional: hide/show UI based on state if needed
          }}
        />
      )}

      {/* UI Overlay */}
      <div className="relative z-20 flex flex-col items-center justify-center h-full w-full pointer-events-none">
        
        {/* Intro Screen */}
        {!started && (
          <div className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/20 shadow-2xl pointer-events-auto flex flex-col items-center gap-6 animate-fade-in max-w-md w-full mx-4">
            <h1 className="text-5xl font-bold text-center bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent drop-shadow-lg">
              Cosmic Cupid
            </h1>
            <p className="text-xl text-center text-gray-200">
              Reveal the romance written in the stars.
            </p>
            
            <input
              type="text"
              placeholder="Enter beloved's name..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-black/30 border border-white/30 rounded-lg text-center text-2xl text-pink-200 placeholder-pink-200/50 focus:outline-none focus:border-pink-400 focus:ring-1 focus:ring-pink-400 transition-all"
            />

            <button
              onClick={handleStart}
              className="w-full px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg text-xl font-semibold shadow-lg hover:shadow-pink-500/30 transform hover:scale-105 transition-all duration-300"
            >
              Start Experience
            </button>
          </div>
        )}

        {/* Experience HUD */}
        {started && (
          <>
            {/* Instruction Overlay (fades out when name revealed) */}
            {!revealName && (
              <div className="absolute top-10 text-center animate-pulse">
                <p className="text-2xl text-purple-200 drop-shadow-md">
                  Hold your hand open to disperse the stars...
                </p>
                <p className="text-2xl text-pink-200 mt-2 font-bold drop-shadow-md">
                  Close your fist to capture their heart.
                </p>
              </div>
            )}

            {/* Revealed Name */}
            {revealName && (
              <div className="absolute top-[60%] flex flex-col items-center animate-bounce-gentle">
                <h2 className="text-6xl md:text-8xl font-bold text-transparent bg-clip-text bg-gradient-to-b from-white to-pink-400 drop-shadow-[0_0_15px_rgba(255,105,180,0.8)] mb-8">
                  {name}
                </h2>
                
                {/* Action Button */}
                {!poem && !loadingPoem && (
                  <button
                    onClick={handleReadStars}
                    className="pointer-events-auto px-8 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/30 rounded-full text-2xl shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all hover:scale-110 flex items-center gap-2"
                  >
                    <span>✨</span> Read the Stars
                  </button>
                )}

                {loadingPoem && (
                   <div className="text-xl text-purple-300 animate-pulse">
                     Consulting the cosmos...
                   </div>
                )}
              </div>
            )}

            {/* Poem Display */}
            {poem && (
              <div className="absolute bottom-10 w-full max-w-3xl px-6 pointer-events-auto">
                <div className="bg-black/40 backdrop-blur-xl p-8 rounded-2xl border border-pink-500/30 text-center shadow-[0_0_50px_rgba(128,0,128,0.4)]">
                  <p className="text-3xl md:text-4xl text-pink-100 leading-relaxed italic drop-shadow-md">
                    "{poem}"
                  </p>
                  {isReading && (
                    <div className="mt-4 flex justify-center gap-1">
                      {[1,2,3].map(i => (
                        <div key={i} className="w-2 h-2 bg-white rounded-full animate-bounce" style={{animationDelay: `${i*0.1}s`}}/>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
      
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-900/40 via-[#050011] to-black z-0" />
    </div>
  );
};

export default App;
