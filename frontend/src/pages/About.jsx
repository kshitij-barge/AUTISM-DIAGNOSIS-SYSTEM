// --- 5. ABOUT COMPONENT ---
function About() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800">System Specifications</h2>
        <p className="text-gray-500 mt-2">Technical architecture of the NeuroDiagnose AI Model.</p>
      </div>

      {/* Tech Stack Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
           <div className="bg-blue-50 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
             <Database className="text-blue-600" size={24} />
           </div>
           <h3 className="font-bold text-gray-800 mb-2">Dataset Source</h3>
           <p className="text-gray-600 text-sm leading-relaxed">
             Trained on the <b>ABIDE I & II Preprocessed</b> dataset (Autism Brain Imaging Data Exchange).
             <br/><br/>
             <span className="bg-gray-100 px-2 py-1 rounded text-xs font-medium">750+ Subjects</span>
             <span className="bg-gray-100 px-2 py-1 rounded text-xs font-medium ml-2">Multi-Site Data</span>
           </p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
           <div className="bg-indigo-50 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
             <Cpu className="text-indigo-600" size={24} />
           </div>
           <h3 className="font-bold text-gray-800 mb-2">Model Architecture</h3>
           <p className="text-gray-600 text-sm leading-relaxed">
             <b>Support Vector Machine (SVM)</b> with a linear kernel. Optimized for high-dimensional fMRI feature vectors.
             <br/><br/>
             <span className="bg-green-50 text-green-700 px-2 py-1 rounded text-xs font-medium">72% Accuracy</span>
             <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded text-xs font-medium ml-2">Scikit-Learn</span>
           </p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
           <div className="bg-purple-50 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
             <GitBranch className="text-purple-600" size={24} />
           </div>
           <h3 className="font-bold text-gray-800 mb-2">Preprocessing Pipeline</h3>
           <p className="text-gray-600 text-sm leading-relaxed">
             Standardized via the <b>C-PAC Pipeline</b>.
             <ul className="list-disc list-inside mt-2 text-gray-500">
               <li>Bandpass Filtering (0.01 - 0.1 Hz)</li>
               <li>Nuisance Signal Regression</li>
               <li>Harvard-Oxford Atlas Parcellation</li>
             </ul>
           </p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
           <div className="bg-orange-50 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
             <Share2 className="text-orange-600" size={24} />
           </div>
           <h3 className="font-bold text-gray-800 mb-2">Connectivity Analysis</h3>
           <p className="text-gray-600 text-sm leading-relaxed">
             Analyses <b>Functional Connectivity (FC)</b> matrices based on Pearson Correlation coefficients between 111 brain regions (ROIs).
             Features are flattened and normalized before classification.
           </p>
        </div>
      </div>

      {/* Visual Pipeline Flow */}
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
        <h3 className="font-bold text-gray-800 mb-8 text-center">Data Processing Flow</h3>
        <div className="relative flex flex-col md:flex-row items-center justify-between gap-4 text-sm z-0">
           {/* Connecting Line */}
           <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-100 -z-10 hidden md:block"></div>

           <div className="bg-white border border-gray-200 p-4 rounded-xl text-center w-full md:w-40">
             <div className="font-bold text-gray-800">fMRI Input</div>
             <div className="text-xs text-gray-400 mt-1">.1D Time Series</div>
           </div>
           
           <div className="bg-white border border-gray-200 p-4 rounded-xl text-center w-full md:w-40">
             <div className="font-bold text-gray-800">Correlation</div>
             <div className="text-xs text-gray-400 mt-1">Pearson Matrix</div>
           </div>

           <div className="bg-white border border-gray-200 p-4 rounded-xl text-center w-full md:w-40">
             <div className="font-bold text-gray-800">Feature Extraction</div>
             <div className="text-xs text-gray-400 mt-1">Upper Triangle</div>
           </div>

           <div className="bg-white border border-indigo-100 p-4 rounded-xl text-center w-full md:w-40 shadow-sm ring-2 ring-indigo-50">
             <div className="font-bold text-indigo-600">SVM Prediction</div>
             <div className="text-xs text-gray-400 mt-1">Binary Class</div>
           </div>
        </div>
      </div>
    </div>
  )
}