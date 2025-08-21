import React, { useEffect, useMemo, useRef, useState } from "react";
import Sentiment from "sentiment";
import Confetti from "react-confetti";
import { motion } from "framer-motion";
import "./App.css";

const analyzer = new Sentiment();

const FUN_FACTS = [
  "Smiling can trick your brain into feeling happier! 😀",
  "Kind words are like sunshine for the heart. ☀️",
  "Taking deep breaths can calm a stormy mood. 🌬️",
  "Sharing toys spreads happiness! 🎁",
  "Music can change how we feel. 🎵"
];

const QUIZZES = [
  { q: "Does helping a friend make people happy?", a: "Yes" },
  { q: "Can saying 'thank you' make someone smile?", a: "Yes" },
  { q: "Is it okay to feel sad sometimes?", a: "Yes" },
  { q: "Should we yell to solve problems?", a: "No" }
];

const HINTS = [
  "Try adding happy words like 'love', 'great', or 'awesome'.",
  "Can you rewrite it to be kinder or more positive?",
  "Use emojis to show feeling, like 😀 or 😢!",
  "Turn negatives into problem-solving words."
];

const HAPPY_EMOJIS = ["😀","😄","🥳","🎉","🎈","✨","🌈","😺"];
const SAD_EMOJIS = ["😢","💧","🌧️","😿"];
const NEUTRAL_EMOJIS = ["😐","🤔","☁️"];

function randomItem(arr){ return arr[Math.floor(Math.random()*arr.length)] }

function useLocalStorage(key, initial){
  const [value, setValue] = useState(()=>{
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : initial; }
    catch { return initial; }
  });
  useEffect(()=>{ localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
  return [value, setValue];
}

function EmojiRain({ type }){
  const containerRef = useRef(null);
  useEffect(()=>{
    const container = containerRef.current;
    if(!container) return;
    const emojis = type==="happy" ? HAPPY_EMOJIS : type==="sad" ? SAD_EMOJIS : NEUTRAL_EMOJIS;
    let count = 60;
    const nodes = [];
    for(let i=0;i<count;i++){
      const span = document.createElement("span");
      span.className = "emoji";
      span.textContent = randomItem(emojis);
      span.style.left = Math.random()*100 + "vw";
      span.style.animationDuration = (5 + Math.random()*4) + "s";
      span.style.fontSize = (20 + Math.random()*22) + "px";
      span.style.opacity = 0.8;
      container.appendChild(span);
      nodes.push(span);
    }
    const t = setTimeout(()=>nodes.forEach(n=>n.remove()), 10000);
    return ()=>{ clearTimeout(t); nodes.forEach(n=>n.remove()); };
  },[type]);
  return <div ref={containerRef} className="rain-container" aria-hidden="true" />;
}

export default function App(){
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [theme, setTheme] = useState("neutral");
  const [fact, setFact] = useState(randomItem(FUN_FACTS));
  const [quiz, setQuiz] = useState(randomItem(QUIZZES));
  const [streak, setStreak] = useLocalStorage("happy_streak", 0);
  const [stickers, setStickers] = useLocalStorage("stickers", []);
  const [confetti, setConfetti] = useState(false);
  const audioRef = useRef(new Audio("/happy.mp3"));
  const [speaking, setSpeaking] = useState(false);

  // compute analysis
  const analysis = useMemo(()=> analyzer.analyze(text || ""), [text]);

  const labelInfo = useMemo(()=>{
    const score = analysis.score;
    if(score > 0) return {label:"Happy 😀", type:"happy", tip:"Happy words are like sunshine!", grad:"theme-happy"};
    if(score < 0) return {label:"Sad 😢", type:"sad", tip:"Sad words mean someone needs a hug.", grad:"theme-sad"};
    return {label:"Neutral 😐", type:"neutral", tip:"Neutral words are calm, like a cloudy day.", grad:"theme-neutral"};
  }, [analysis]);

  function analyzeNow(){
    setResult({
      score: analysis.score,
      positive: analysis.positive,
      negative: analysis.negative
    });
    setFact(randomItem(FUN_FACTS));
    setQuiz(randomItem(QUIZZES));
    setConfetti(analysis.score > 0);
    if(analysis.score > 0){
      const next = [...stickers, randomItem(HAPPY_EMOJIS)];
      setStickers(next.slice(-12));
      setStreak(streak + 1);
      // play happy by default if paused
      if(audioRef.current.paused){ try { audioRef.current.src="/happy.mp3"; audioRef.current.play(); } catch {} }
    } else {
      setStreak(0);
    }
    speakOut(`${labelInfo.label}. ${labelInfo.tip}`);
  }

  function speakOut(textToSpeak){
    try {
      const s = window.speechSynthesis;
      if(!s) return;
      s.cancel();
      const u = new SpeechSynthesisUtterance(textToSpeak);
      u.onend = ()=> setSpeaking(false);
      setSpeaking(true);
      s.speak(u);
    } catch {}
  }

  function playSong(name){
    try {
      audioRef.current.src = `/${name}.mp3`;
      audioRef.current.loop = true;
      audioRef.current.play();
    } catch {}
  }
  function pauseSong(){ try{ audioRef.current.pause(); } catch{} }
  function stopSong(){ try{ audioRef.current.pause(); audioRef.current.currentTime = 0; } catch{} }

  const meterWidth = Math.min(100, Math.max(0, (analysis.score + 5) * 10)); // map -5..+5 to 0..100

  return (
    <div className={`app ${labelInfo.grad}`}>
      {confetti && <Confetti numberOfPieces={250} recycle={false} />}
      {(result) && <EmojiRain type={labelInfo.type} />}

      <motion.h1
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        🎉 Kids Sentiment Playground
      </motion.h1>

      <div className="card">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          Type a sentence and press <b>Analyze</b>. The app shows Happy, Sad, or Neutral — with music, confetti, and tips!
        </motion.p>

        <textarea
          value={text}
          onChange={e=>setText(e.target.value)}
          placeholder="I love ice cream! 🍦 (try me)"
        />

        <div className="controls">
          <button style={{background:"#3b82f6", color:"#fff"}} onClick={analyzeNow}>Analyze 🔍</button>
          <button style={{background:"#10b981", color:"#fff"}} onClick={()=>playSong("happy")}>Play Happy ▶</button>
          <button style={{background:"#8b5cf6", color:"#fff"}} onClick={()=>playSong("calm")}>Play Calm 🎶</button>
          <button style={{background:"#ef4444", color:"#fff"}} onClick={stopSong}>Stop ⏹</button>
          <button style={{background:"#f59e0b", color:"#fff"}} onClick={()=>speakOut("You are doing great! Keep exploring feelings.")}>
            🔊 Cheer Me
          </button>
        </div>

        <div className="badge">Streak: {streak} 🌟</div>
        <div className="badge">Words: {text.trim().split(/\s+/).filter(Boolean).length}</div>
        <div className="badge">Hints: {randomItem(HINTS)}</div>

        <div className="meter" aria-label="happiness meter">
          <div style={{width: meterWidth + "%"}} />
        </div>

        {result && (
          <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <h2>{labelInfo.label}</h2>
            <p>{labelInfo.tip}</p>
            <p><b>Positive:</b> {result.positive.join(", ") || "—"}</p>
            <p><b>Negative:</b> {result.negative.join(", ") || "—"}</p>
            <p className="badge">💡 {fact}</p>
            <div className="badge">🎖️ Stickers: {stickers.join(" ") || "None yet"}</div>
          </motion.div>
        )}

        <div className="card" style={{marginTop:12}}>
          <h3>Quiz Time 📝</h3>
          <p>{quiz.q}</p>
          <p style={{fontSize:14, opacity:0.8}}>(Answer: {quiz.a})</p>
        </div>

        <div className="footer">Made for kids • Offline-friendly • No data leaves the browser</div>
      </div>
    </div>
  );
}
