import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import axios from 'axios'
import { jsPDF } from "jspdf"
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { Pie } from 'react-chartjs-2'
import { 
  LayoutDashboard, 
  ScanLine, 
  FileText, 
  History as HistoryIcon, 
  Activity, 
  BrainCircuit, 
  Download, 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle,
  Database,
  Cpu,
  GitBranch,
  Share2,
  Zap,
  Layers,
  Microscope,
  Lightbulb,
  User,
  Calendar,
  Hash,
  Stethoscope,
  Loader2
} from 'lucide-react'

// Register ChartJS components
ChartJS.register(ArcElement, Tooltip, Legend)

// --- HELPER: Convert Image URL to Base64 for PDF ---
const getDataUrl = (url) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.src = url;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
  });
}

// --- 0. COMPONENT: MODEL SPECS CARD (MOVED TO ABOUT PAGE) ---
function ModelSpecs() {
  return (
    <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-xl border border-slate-700 mb-8 transform transition-all hover:scale-[1.01]">
      <div className="flex items-center gap-3 mb-4 border-b border-slate-700 pb-3">
        <div className="bg-blue-600 p-2 rounded-lg">
          <Zap size={20} className="text-white" />
        </div>
        <div>
          <h3 className="font-bold text-lg leading-none">Live Model Architecture</h3>
          <span className="text-xs text-blue-300 font-mono">v5.1.0 (Hybrid Super-Model)</span>
        </div>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div className="bg-slate-800 p-3 rounded-xl border border-slate-700">
          <div className="text-slate-400 text-xs mb-1">Core Engine</div>
          <div className="font-bold text-green-400 font-mono">1D-CNN (Deep Learning)</div>
        </div>
        <div className="bg-slate-800 p-3 rounded-xl border border-slate-700">
          <div className="text-slate-400 text-xs mb-1">Input Features</div>
          <div className="font-bold text-blue-300 font-mono">1,024 (Filtered)</div>
        </div>
        <div className="bg-slate-800 p-3 rounded-xl border border-slate-700">
          <div className="text-slate-400 text-xs mb-1">Training Acc.</div>
          <div className="font-bold text-yellow-300 font-mono">95.39%</div>
        </div>
        <div className="bg-slate-800 p-3 rounded-xl border border-slate-700">
          <div className="text-slate-400 text-xs mb-1">Validation Acc.</div>
          <div className="font-bold text-white font-mono">85.92%</div>
        </div>
      </div>
    </div>
  )
}

// --- 1. SIDEBAR COMPONENT ---
function Sidebar() {
  const location = useLocation();
  const menuItems = [
    { path: '/', icon: <ScanLine size={20} />, label: 'Clinical Scanner' }, 
    { path: '/history', icon: <HistoryIcon size={20} />, label: 'Patient History' },
    { path: '/about', icon: <FileText size={20} />, label: 'System Specs' },
  ];

  return (
    <div className="w-64 bg-white h-screen fixed left-0 top-0 border-r border-gray-200 shadow-sm flex flex-col z-10">
      <div className="p-6 flex items-center gap-3 border-b border-gray-100">
        <div className="bg-primary p-2 rounded-lg text-white">
          <BrainCircuit size={24} />
        </div>
        <div>
          <h1 className="font-bold text-gray-800 text-lg tracking-tight">NeuroDiagnose</h1>
          <p className="text-xs text-gray-500 font-medium">AI Medical Assistant</p>
        </div>
      </div>

      <nav className="mt-6 flex-1 px-4 space-y-2">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium ${
              location.pathname === item.path
                ? 'bg-primary/10 text-primary shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            {item.icon}
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="p-4 m-4 bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl text-white">
        <div className="flex items-center gap-2 mb-2">
          <Activity size={16} className="text-green-400" />
          <span className="text-xs font-bold uppercase tracking-wider">System Status</span>
        </div>
        <p className="text-xs text-gray-400">Backend: <span className="text-green-400">Online</span></p>
        <p className="text-xs text-gray-400">Pipeline: <span className="text-blue-300">Active</span></p>
      </div>
    </div>
  );
}

// --- 2. SCANNER COMPONENT ---
function Scanner() {
  const [file, setFile] = useState(null)
  const [patientData, setPatientData] = useState({
    name: '',
    age: '',
    gender: 'Male',
    id: ''
  })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [progressStep, setProgressStep] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    setPatientData(prev => ({...prev, id: 'PT-' + Math.floor(Math.random() * 10000)}))
  }, [])

  const handleFileChange = (e) => {
    if(e.target.files[0]) setFile(e.target.files[0])
    setResult(null)
  }

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setResult(null);
    }
  };

  const handleInputChange = (e) => {
    setPatientData({...patientData, [e.target.name]: e.target.value})
  }

  const simulateProgress = () => {
    setProgressStep(0)
    const steps = [10, 30, 60, 85, 95] 
    let current = 0
    
    const interval = setInterval(() => {
      if (current < steps.length) {
        setProgressStep(steps[current])
        current++
      } else {
        clearInterval(interval)
      }
    }, 800) 
    return interval
  }

  const handleUpload = async () => {
    if (!file || !patientData.name) {
        alert("Please fill in patient details and upload a file.")
        return;
    }
    
    setLoading(true)
    const timer = simulateProgress() 
    
    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await axios.post('http://127.0.0.1:5000/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      
      setTimeout(() => {
        setResult(response.data)
        setLoading(false)
        setProgressStep(100)
        
        const historyItem = {
          name: patientData.id, 
          diagnosis: response.data.diagnosis,
          confidence: response.data.confidence,
          date: new Date().toLocaleTimeString(),
          raw: response.data.raw_score
        }
        const existingHistory = JSON.parse(localStorage.getItem('scanHistory') || '[]')
        localStorage.setItem('scanHistory', JSON.stringify([historyItem, ...existingHistory].slice(0, 10)))
      }, 1000)

    } catch (err) {
      alert("Error connecting to server. Is the Python backend running?")
      setLoading(false)
    } finally {
        clearInterval(timer)
    }
  }

  // --- PDF GENERATOR (UPDATED FIX FOR OVERLAPPING TEXT) ---
  const generatePDF = async () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // 1. HEADER
    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("NeuroDiagnose", 20, 20);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("AI-Assisted Neurology & Imaging Center", 20, 28);
    
    const reportId = Math.random().toString(36).substr(2, 9).toUpperCase();
    doc.text(`Report ID: ${reportId}`, pageWidth - 60, 20);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, pageWidth - 60, 28);

    // 2. PATIENT INFO BLOCK 
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.text("PATIENT INFORMATION", 20, 50);
    doc.setLineWidth(0.5);
    doc.line(20, 52, pageWidth - 20, 52);
    
    doc.setFont("helvetica", "bold"); doc.text("Patient Name:", 20, 60);
    doc.setFont("helvetica", "normal"); doc.text(patientData.name, 50, 60);

    doc.setFont("helvetica", "bold"); doc.text("Patient ID:", 20, 68);
    doc.setFont("helvetica", "normal"); doc.text(patientData.id, 50, 68);

    doc.setFont("helvetica", "bold"); doc.text("Age / Gender:", 120, 60);
    doc.setFont("helvetica", "normal"); doc.text(`${patientData.age} Y / ${patientData.gender}`, 150, 60);

    doc.setFont("helvetica", "bold"); doc.text("Ref. File:", 120, 68);
    doc.setFont("helvetica", "normal"); doc.text(file.name.substring(0, 15)+"...", 150, 68);

    // 3. DIAGNOSTIC IMPRESSION
    doc.setFillColor(241, 245, 249);
    doc.rect(20, 80, pageWidth - 40, 30, 'F');
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("DIAGNOSTIC IMPRESSION:", 25, 92);
    
    doc.setFontSize(16);
    if (result.diagnosis.includes("Autism")) {
        doc.setTextColor(220, 38, 38);
    } else {
        doc.setTextColor(22, 163, 74);
    }
    doc.text(result.diagnosis.toUpperCase(), 25, 102);
    
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(10);
    doc.text(`(Confidence Score: ${result.confidence})`, 120, 102);

    // 4. FINDINGS & XAI (DYNAMIC TEXT WRAPPING FIX)
    let yPos = 125;
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("CLINICAL FINDINGS (AI ANALYSIS)", 20, yPos);
    yPos += 8;
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const intro = "Analysis of functional connectivity matrices reveals specific biomarkers associated with the diagnosis. The following regions exhibited abnormal synchronization patterns:";
    
    // Calculate exact height needed for intro paragraph
    const introLines = doc.splitTextToSize(intro, pageWidth - 40);
    doc.text(introLines, 20, yPos);
    yPos += (introLines.length * 5) + 5; 

    if (result.explanation) {
        doc.setFont("helvetica", "italic");
        doc.setTextColor(70, 70, 70);
        
        doc.text("• Detailed Connectivity Analysis:", 25, yPos);
        yPos += 6;
        
        // This is the fix! It counts the lines and expands the spacing perfectly.
        const expLines = doc.splitTextToSize(result.explanation, pageWidth - 50);
        doc.text(expLines, 30, yPos);
        yPos += (expLines.length * 5) + 10; 
    }

    // 5. VISUAL EVIDENCE
    if (result.heatmap_url) {
        try {
            const imgData = await getDataUrl(result.heatmap_url);
            
            // Auto page-break if XAI text was too long
            if (yPos > 180) { 
                doc.addPage(); 
                yPos = 20; 
            }
            
            doc.setTextColor(0, 0, 0);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(12);
            doc.text("VISUAL EVIDENCE (3D CONNECTOME)", 20, yPos);
            yPos += 10;
            doc.addImage(imgData, 'PNG', 40, yPos, 130, 90);
            yPos += 100;
            doc.setFontSize(9);
            doc.setTextColor(100, 100, 100);
            doc.setFont("helvetica", "italic");
            doc.text("Fig 1. Glass brain visualization showing top tier strongest functional connections.", 40, yPos);
        } catch (e) {
            console.error("Image loading failed for PDF", e);
        }
    }

    // 6. FOOTER
    doc.setDrawColor(30, 41, 59);
    doc.line(20, pageHeight - 30, pageWidth - 20, pageHeight - 30);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text("Electronically Signed by: NeuroDiagnose AI System v5.1", 20, pageHeight - 20);
    doc.text("Disclaimer: This report is generated by AI for research support and screening purposes only.", 20, pageHeight - 15);
    doc.text("Final diagnosis must be confirmed by a certified neurologist.", 20, pageHeight - 11);

    doc.save(`NeuroDiagnose_${patientData.name.replace(" ", "_")}.pdf`);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6 flex justify-between items-end">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Clinical Evaluation</h2>
            <p className="text-gray-500">New patient scan processing & diagnosis.</p>
        </div>
        <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
            <Activity size={12} /> SYSTEM READY
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: INPUT FORM & UPLOAD */}
        <div className="lg:col-span-1 space-y-6">
            
            {/* Patient Info Card */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                    <User size={18} className="text-primary"/> Patient Details
                </h3>
                <div className="space-y-3">
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase">Full Name</label>
                        <input type="text" name="name" value={patientData.name} onChange={handleInputChange} className="w-full mt-1 p-2 border border-gray-200 rounded-lg text-sm focus:border-primary outline-none" placeholder="e.g. John Doe" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs font-semibold text-gray-500 uppercase">Age</label>
                            <input type="number" name="age" value={patientData.age} onChange={handleInputChange} className="w-full mt-1 p-2 border border-gray-200 rounded-lg text-sm outline-none" placeholder="25" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-500 uppercase">Gender</label>
                            <select name="gender" value={patientData.gender} onChange={handleInputChange} className="w-full mt-1 p-2 border border-gray-200 rounded-lg text-sm outline-none bg-white">
                                <option>Male</option>
                                <option>Female</option>
                                <option>Other</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase">Patient ID (Auto)</label>
                        <div className="flex items-center gap-2 mt-1 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-500">
                            <Hash size={14} /> {patientData.id}
                        </div>
                    </div>
                </div>
            </div>

            {/* Upload Card */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                    <UploadCloud size={18} className="text-primary"/> fMRI Data Source
                </h3>
                <div 
                    className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center transition-all duration-300 relative ${
                    isDragging ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary/50'
                    }`}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                >
                    <p className="font-medium text-gray-600 text-sm text-center">Drag & drop .1D file</p>
                    <input type="file" onChange={handleFileChange} accept=".1D" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                </div>
                {file && (
                    <div className="mt-3 bg-blue-50 text-blue-700 p-2 rounded-lg text-xs flex items-center gap-2">
                        <FileText size={14} /> {file.name.substring(0, 20)}...
                    </div>
                )}
                
                <button 
                    onClick={handleUpload} 
                    disabled={loading || !file}
                    className={`w-full mt-4 py-3 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-primary/20 ${
                    loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-primary hover:bg-indigo-700 hover:scale-[1.02] active:scale-[0.98]'
                    }`}
                >
                    {loading ? 'Analyzing...' : 'Run Diagnostics'}
                </button>
            </div>
        </div>

        {/* RIGHT COLUMN: RESULTS & STATUS */}
        <div className="lg:col-span-2 space-y-6">
            
            {/* 1. LOADING STATE */}
            {loading && (
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center min-h-[400px]">
                    <div className="relative w-24 h-24 mb-6">
                        <div className="absolute inset-0 border-4 border-gray-100 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                        <BrainCircuit className="absolute inset-0 m-auto text-primary animate-pulse" size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">Processing Scan Data...</h3>
                    <p className="text-gray-500 text-sm mb-6">Please wait while the AI pipeline executes.</p>
                    
                    <div className="w-full max-w-md space-y-3">
                        <div className="flex justify-between text-xs font-semibold text-gray-500 uppercase">
                            <span>Preprocessing</span>
                            <span>{progressStep}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-primary transition-all duration-300" style={{width: `${progressStep}%`}}></div>
                        </div>
                        <div className="text-xs text-center text-gray-400 font-mono mt-2">
                            {progressStep < 30 && "Normalizing Time-Series Data..."}
                            {progressStep >= 30 && progressStep < 60 && "Calculating Pearson Correlation Matrix..."}
                            {progressStep >= 60 && progressStep < 80 && "Extracting Top 1,024 Biomarkers..."}
                            {progressStep >= 80 && "Running Hybrid 1D-CNN Inference..."}
                        </div>
                    </div>
                </div>
            )}

            {/* 2. EMPTY STATE */}
            {!result && !loading && (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200 p-12 min-h-[400px]">
                    <Stethoscope size={64} className="mb-4 opacity-10" />
                    <p className="font-medium">Ready for Intake</p>
                    <p className="text-xs mt-1">Enter patient details and upload scan to begin.</p>
                </div>
            )}

            {/* 3. RESULTS DASHBOARD */}
            {result && !loading && (
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100 animate-slide-up">
                    <div className={`p-6 text-white flex justify-between items-center ${result.raw_score > 0.5 ? 'bg-gradient-to-r from-red-500 to-pink-600' : 'bg-gradient-to-r from-emerald-500 to-teal-600'}`}>
                        <div>
                            <div className="flex items-center gap-2 mb-1 opacity-90">
                                {result.raw_score > 0.5 ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                                <span className="text-xs font-bold uppercase tracking-wide">Diagnosis Result</span>
                            </div>
                            <h3 className="text-3xl font-bold">{result.diagnosis}</h3>
                        </div>
                        <div className="text-right">
                            <span className="block text-xs opacity-80 uppercase">Confidence</span>
                            <span className="text-2xl font-bold">{result.confidence}</span>
                        </div>
                    </div>

                    <div className="p-6">
                        {result.explanation && (
                            <div className="mb-6 bg-amber-50 p-4 rounded-xl border border-amber-100">
                                <p className="text-xs font-bold text-amber-700 uppercase mb-2 flex items-center gap-2">
                                    <Lightbulb size={14} /> Clinical Findings (AI Explanation)
                                </p>
                                <p className="text-sm text-amber-900 leading-relaxed italic">
                                    "{result.explanation}"
                                </p>
                            </div>
                        )}

                        {result.heatmap_url && (
                        <div className="mb-6">
                            <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                            <BrainCircuit size={16} className="text-primary" /> 3D Functional Connectome (Cortex)
                            </p>
                            <div className="rounded-xl overflow-hidden border border-gray-200 shadow-inner bg-slate-900 p-4 flex items-center justify-center">
                            <img src={result.heatmap_url} alt="Heatmap" className="w-full h-auto rounded-lg shadow-2xl" />
                            </div>
                        </div>
                        )}

                        <button 
                        onClick={generatePDF}
                        className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold hover:bg-black transition-colors flex items-center justify-center gap-2 shadow-lg"
                        >
                        <Download size={18} /> Download Medical Report (PDF)
                        </button>
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  )
}

// --- 3. HISTORY COMPONENT ---
function History() {
  const history = JSON.parse(localStorage.getItem('scanHistory') || '[]');
  
  const asdCount = history.filter(h => (h.diagnosis || "").includes('Autism')).length;
  const controlCount = history.filter(h => (h.diagnosis || "").includes('Control')).length;

  const chartData = {
    labels: ['Autism (ASD)', 'Control'],
    datasets: [{
      data: [asdCount, controlCount],
      backgroundColor: ['#EF4444', '#10B981'],
      borderWidth: 0,
    }],
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800">Patient History</h2>
        <p className="text-gray-500">Recent scans and statistical overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
           <h3 className="text-gray-500 text-sm font-medium mb-1">Total Scans</h3>
           <p className="text-3xl font-bold text-gray-800">{history.length}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
           <h3 className="text-gray-500 text-sm font-medium mb-1">ASD Detected</h3>
           <p className="text-3xl font-bold text-red-500">{asdCount}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
           <h3 className="text-gray-500 text-sm font-medium mb-1">Controls</h3>
           <p className="text-3xl font-bold text-emerald-500">{controlCount}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-50">
            <h3 className="font-bold text-gray-800">Recent Logs</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                <tr>
                  <th className="px-6 py-4 font-semibold">Patient ID</th>
                  <th className="px-6 py-4 font-semibold">Diagnosis</th>
                  <th className="px-6 py-4 font-semibold">Confidence</th>
                  <th className="px-6 py-4 font-semibold">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {history.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.name.substring(0, 20)}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        (item.diagnosis || "").includes('Autism') 
                          ? 'bg-red-50 text-red-600' 
                          : 'bg-emerald-50 text-emerald-600'
                      }`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${
                          (item.diagnosis || "").includes('Autism') ? 'bg-red-500' : 'bg-emerald-500'
                        }`} />
                        {(item.diagnosis || "").includes('Autism') ? 'ASD' : 'Control'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{item.confidence}</td>
                    <td className="px-6 py-4 text-sm text-gray-400">{item.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
          <h3 className="font-bold text-gray-800 mb-6">Distribution</h3>
          <div className="h-64 flex items-center justify-center">
             <Pie data={chartData} options={{plugins:{legend:{position:'bottom'}}}} />
          </div>
        </div>
      </div>
    </div>
  )
}

// --- 5. ABOUT COMPONENT ---
function About() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800">System Specifications</h2>
        <p className="text-gray-500 mt-2">Technical architecture of the Hybrid 1D-CNN Pipeline.</p>
      </div>

      <ModelSpecs />

      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
        <h3 className="font-bold text-gray-800 mb-8 text-center">Hybrid Processing Pipeline</h3>
        <div className="relative flex flex-col md:flex-row items-center justify-between gap-4 text-sm z-0">
           <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-100 -z-10 hidden md:block"></div>

           <div className="bg-white border border-gray-200 p-4 rounded-xl text-center w-full md:w-40">
             <div className="font-bold text-gray-800">fMRI Input</div>
             <div className="text-xs text-gray-400 mt-1">.1D Time Series</div>
           </div>
           
           <div className="bg-white border border-gray-200 p-4 rounded-xl text-center w-full md:w-40">
             <div className="font-bold text-gray-800">Correlation</div>
             <div className="text-xs text-gray-400 mt-1">Pearson Matrix</div>
           </div>

           <div className="bg-white border border-gray-200 p-4 rounded-xl text-center w-full md:w-40 ring-2 ring-purple-50">
             <div className="font-bold text-purple-600">Hybrid Filtering</div>
             <div className="text-xs text-gray-400 mt-1">Top 1024 Features</div>
           </div>

           <div className="bg-white border border-indigo-100 p-4 rounded-xl text-center w-full md:w-40 shadow-sm ring-2 ring-indigo-50">
             <div className="font-bold text-indigo-600">1D-CNN</div>
             <div className="text-xs text-gray-400 mt-1">Deep Learning</div>
           </div>
        </div>
      </div>
    </div>
  )
}

// --- 6. MAIN APP LAYOUT ---
function App() {
  return (
    <Router>
      <div className="flex min-h-screen bg-gray-50/50">
        <Sidebar />
        <main className="flex-1 ml-64 p-8">
          <Routes>
            <Route path="/" element={<Scanner />} />
            <Route path="/history" element={<History />} />
            <Route path="/about" element={<About />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App