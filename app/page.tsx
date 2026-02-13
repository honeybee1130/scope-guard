'use client';

import { useState, useEffect } from 'react';
import jsPDF from 'jspdf';

interface Project {
  clientName: string;
  projectName: string;
  scopeDescription: string;
  agreedPrice: number;
  agreedHours: number;
}

interface ChangeRequest {
  id: string;
  description: string;
  hours: number;
  rate: number;
  date: string;
}

export default function Home() {
  const [project, setProject] = useState<Project | null>(null);
  const [changes, setChanges] = useState<ChangeRequest[]>([]);
  const [showProjectForm, setShowProjectForm] = useState(false);
  
  // Form states
  const [clientName, setClientName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [scopeDescription, setScopeDescription] = useState('');
  const [agreedPrice, setAgreedPrice] = useState('');
  const [agreedHours, setAgreedHours] = useState('');
  
  // Change request form
  const [changeDescription, setChangeDescription] = useState('');
  const [changeHours, setChangeHours] = useState('');

  // Load from localStorage on mount
  useEffect(() => {
    const savedProject = localStorage.getItem('scopeGuard_project');
    const savedChanges = localStorage.getItem('scopeGuard_changes');
    
    if (savedProject) {
      setProject(JSON.parse(savedProject));
    }
    if (savedChanges) {
      setChanges(JSON.parse(savedChanges));
    }
  }, []);

  // Save to localStorage when data changes
  useEffect(() => {
    if (project) {
      localStorage.setItem('scopeGuard_project', JSON.stringify(project));
    }
  }, [project]);

  useEffect(() => {
    localStorage.setItem('scopeGuard_changes', JSON.stringify(changes));
  }, [changes]);

  const handleProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newProject: Project = {
      clientName,
      projectName,
      scopeDescription,
      agreedPrice: parseFloat(agreedPrice),
      agreedHours: parseFloat(agreedHours),
    };
    setProject(newProject);
    setShowProjectForm(false);
  };

  const handleAddChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;

    const hourlyRate = project.agreedPrice / project.agreedHours;
    const newChange: ChangeRequest = {
      id: Date.now().toString(),
      description: changeDescription,
      hours: parseFloat(changeHours),
      rate: hourlyRate,
      date: new Date().toISOString().split('T')[0],
    };

    setChanges([...changes, newChange]);
    setChangeDescription('');
    setChangeHours('');
  };

  const handleDeleteChange = (id: string) => {
    setChanges(changes.filter(change => change.id !== id));
  };

  const calculateTotals = () => {
    const totalChangeHours = changes.reduce((sum, change) => sum + change.hours, 0);
    const totalChangeCost = changes.reduce((sum, change) => sum + (change.hours * change.rate), 0);
    const originalPrice = project?.agreedPrice || 0;
    const totalPrice = originalPrice + totalChangeCost;
    const percentageOver = originalPrice > 0 ? (totalChangeCost / originalPrice) * 100 : 0;

    return {
      originalPrice,
      totalChangeCost,
      totalPrice,
      percentageOver,
      totalChangeHours,
    };
  };

  const getBadgeColor = (percentage: number) => {
    if (percentage < 10) return 'bg-green-500';
    if (percentage < 25) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const exportToPDF = () => {
    if (!project) return;

    const doc = new jsPDF();
    const totals = calculateTotals();

    // Header
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('CHANGE ORDER', 105, 20, { align: 'center' });

    // Project Details
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Project Details', 20, 40);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Client: ${project.clientName}`, 20, 50);
    doc.text(`Project: ${project.projectName}`, 20, 57);
    doc.text(`Original Scope: ${project.scopeDescription}`, 20, 64);
    doc.text(`Agreed Price: $${project.agreedPrice.toFixed(2)}`, 20, 71);
    doc.text(`Agreed Hours: ${project.agreedHours}`, 20, 78);

    // Changes Section
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Change Requests', 20, 95);

    let yPosition = 105;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    
    changes.forEach((change, index) => {
      const cost = change.hours * change.rate;
      doc.text(`${index + 1}. ${change.description}`, 20, yPosition);
      doc.text(`${change.hours} hrs × $${change.rate.toFixed(2)}/hr = $${cost.toFixed(2)}`, 30, yPosition + 5);
      doc.text(`Date: ${change.date}`, 30, yPosition + 10);
      yPosition += 20;

      // Add new page if needed
      if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
      }
    });

    // Totals
    yPosition += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Summary', 20, yPosition);
    yPosition += 8;
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Original Contract: $${totals.originalPrice.toFixed(2)}`, 20, yPosition);
    doc.text(`Additional Changes: $${totals.totalChangeCost.toFixed(2)}`, 20, yPosition + 7);
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`Total Amount Due: $${totals.totalPrice.toFixed(2)}`, 20, yPosition + 17);

    // Signature lines
    yPosition += 35;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.line(20, yPosition, 90, yPosition);
    doc.line(120, yPosition, 190, yPosition);
    doc.text('Client Signature', 20, yPosition + 5);
    doc.text('Date', 120, yPosition + 5);

    yPosition += 20;
    doc.line(20, yPosition, 90, yPosition);
    doc.line(120, yPosition, 190, yPosition);
    doc.text('Freelancer Signature', 20, yPosition + 5);
    doc.text('Date', 120, yPosition + 5);

    // Save
    doc.save(`Change_Order_${project.projectName.replace(/\s+/g, '_')}.pdf`);
  };

  const totals = project ? calculateTotals() : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
      {/* Header */}
      <header className="border-b border-gray-700 bg-gray-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                Scope Guard
              </h1>
              <p className="text-gray-400 text-sm mt-1">Stop losing money to scope creep</p>
            </div>
            {project && (
              <button
                onClick={() => setShowProjectForm(true)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors text-sm"
              >
                Edit Project
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {!project || showProjectForm ? (
          /* Project Setup Form */
          <div className="max-w-2xl mx-auto">
            <div className="bg-gray-800 rounded-xl p-8 shadow-2xl border border-gray-700">
              <h2 className="text-2xl font-bold mb-6 text-indigo-400">
                {project ? 'Edit Project' : 'Create New Project'}
              </h2>
              <form onSubmit={handleProjectSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Client Name</label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Project Name</label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Original Scope Description</label>
                  <textarea
                    value={scopeDescription}
                    onChange={(e) => setScopeDescription(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none"
                    rows={4}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-300">Agreed Price ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={agreedPrice}
                      onChange={(e) => setAgreedPrice(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-300">Agreed Hours</label>
                    <input
                      type="number"
                      step="0.5"
                      value={agreedHours}
                      onChange={(e) => setAgreedHours(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-lg font-semibold transition-colors shadow-lg shadow-indigo-500/30"
                  >
                    {project ? 'Update Project' : 'Create Project'}
                  </button>
                  {project && (
                    <button
                      type="button"
                      onClick={() => setShowProjectForm(false)}
                      className="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        ) : (
          /* Dashboard */
          <div className="space-y-6">
            {/* Running Totals */}
            <div className="bg-gradient-to-r from-indigo-900/40 to-purple-900/40 rounded-xl p-6 shadow-2xl border border-indigo-500/30">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-indigo-300">Project Overview</h2>
                {totals && totals.percentageOver > 0 && (
                  <div className={`${getBadgeColor(totals.percentageOver)} px-4 py-2 rounded-full text-white font-bold text-sm shadow-lg`}>
                    +{totals.percentageOver.toFixed(1)}% over scope
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <p className="text-gray-400 text-sm mb-1">Original</p>
                  <p className="text-3xl font-bold text-white">${totals?.originalPrice.toFixed(2)}</p>
                  <p className="text-gray-500 text-xs mt-1">{project.projectName}</p>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <p className="text-gray-400 text-sm mb-1">Changes</p>
                  <p className="text-3xl font-bold text-yellow-400">${totals?.totalChangeCost.toFixed(2)}</p>
                  <p className="text-gray-500 text-xs mt-1">{changes.length} change request{changes.length !== 1 ? 's' : ''}</p>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-4 border border-indigo-700">
                  <p className="text-gray-400 text-sm mb-1">Total</p>
                  <p className="text-3xl font-bold text-indigo-400">${totals?.totalPrice.toFixed(2)}</p>
                  <p className="text-gray-500 text-xs mt-1">{project.agreedHours + (totals?.totalChangeHours || 0)} hours</p>
                </div>
              </div>
            </div>

            {/* Project Details Card */}
            <div className="bg-gray-800 rounded-xl p-6 shadow-xl border border-gray-700">
              <h3 className="text-lg font-bold mb-4 text-indigo-400">Project Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-400">Client</p>
                  <p className="font-semibold">{project.clientName}</p>
                </div>
                <div>
                  <p className="text-gray-400">Project</p>
                  <p className="font-semibold">{project.projectName}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-gray-400 mb-1">Original Scope</p>
                  <p className="text-gray-200 bg-gray-700/50 p-3 rounded-lg">{project.scopeDescription}</p>
                </div>
              </div>
            </div>

            {/* Add Change Request Form */}
            <div className="bg-gray-800 rounded-xl p-6 shadow-xl border border-gray-700">
              <h3 className="text-lg font-bold mb-4 text-indigo-400">Log Change Request</h3>
              <form onSubmit={handleAddChange} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Change Description</label>
                  <input
                    type="text"
                    value={changeDescription}
                    onChange={(e) => setChangeDescription(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    placeholder="e.g., Add user authentication system"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-300">Estimated Hours</label>
                    <input
                      type="number"
                      step="0.5"
                      value={changeHours}
                      onChange={(e) => setChangeHours(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-300">Hourly Rate</label>
                    <input
                      type="text"
                      value={`$${(project.agreedPrice / project.agreedHours).toFixed(2)}`}
                      className="w-full px-4 py-3 bg-gray-600 border border-gray-600 rounded-lg outline-none text-gray-400"
                      disabled
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full px-6 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-lg font-semibold transition-colors shadow-lg shadow-indigo-500/30"
                    >
                      Add Change
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Changes Log */}
            {changes.length > 0 && (
              <div className="bg-gray-800 rounded-xl p-6 shadow-xl border border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-indigo-400">Change Log</h3>
                  <button
                    onClick={exportToPDF}
                    className="px-6 py-2 bg-green-600 hover:bg-green-700 rounded-lg font-semibold transition-colors shadow-lg flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export Change Order PDF
                  </button>
                </div>
                <div className="space-y-3">
                  {changes.map((change, index) => (
                    <div key={change.id} className="bg-gray-700/50 rounded-lg p-4 border border-gray-600 hover:border-gray-500 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="bg-indigo-600 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                              {index + 1}
                            </span>
                            <h4 className="font-semibold text-white">{change.description}</h4>
                          </div>
                          <div className="flex flex-wrap gap-4 text-sm text-gray-300 ml-9">
                            <span>{change.hours} hours</span>
                            <span>×</span>
                            <span>${change.rate.toFixed(2)}/hr</span>
                            <span>=</span>
                            <span className="font-bold text-yellow-400">${(change.hours * change.rate).toFixed(2)}</span>
                            <span className="text-gray-500">•</span>
                            <span className="text-gray-400">{change.date}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteChange(change.id)}
                          className="text-red-400 hover:text-red-300 transition-colors ml-4"
                          title="Delete change request"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 mt-16 py-6 bg-gray-900/50">
        <div className="container mx-auto px-4 text-center text-gray-400 text-sm">
          Built with ♥ for freelancers
        </div>
      </footer>
    </div>
  );
}
