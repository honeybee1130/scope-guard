'use client';

import { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import Paywall from './components/Paywall';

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

// Demo data - instantly shows the value
const DEMO_PROJECT: Project = {
  clientName: 'Acme Co',
  projectName: 'Brand Redesign for Acme Co',
  scopeDescription: 'Complete brand redesign including logo, color palette, and 3 page website mockups',
  agreedPrice: 5000,
  agreedHours: 50,
};

const DEMO_CHANGES: ChangeRequest[] = [
  {
    id: '1',
    description: 'Add extra landing page',
    hours: 8,
    rate: 100,
    date: '2026-02-10',
  },
  {
    id: '2',
    description: 'Revise logo 3 more times',
    hours: 5,
    rate: 100,
    date: '2026-02-11',
  },
  {
    id: '3',
    description: 'New social media templates',
    hours: 10,
    rate: 100,
    date: '2026-02-12',
  },
];

export default function Home() {
  const [project, setProject] = useState<Project>(DEMO_PROJECT);
  const [changes, setChanges] = useState<ChangeRequest[]>(DEMO_CHANGES);
  const [isDemo, setIsDemo] = useState(true);
  
  // Change request form
  const [changeDescription, setChangeDescription] = useState('');
  const [changeHours, setChangeHours] = useState('');
  const [changeRate, setChangeRate] = useState('');

  // Load from localStorage on mount
  useEffect(() => {
    const savedProject = localStorage.getItem('scopeGuard_project');
    const savedChanges = localStorage.getItem('scopeGuard_changes');
    const savedIsDemo = localStorage.getItem('scopeGuard_isDemo');
    
    if (savedProject && savedIsDemo === 'false') {
      setProject(JSON.parse(savedProject));
      setChanges(savedChanges ? JSON.parse(savedChanges) : []);
      setIsDemo(false);
    }
  }, []);

  // Save to localStorage when data changes (only if not demo)
  useEffect(() => {
    if (!isDemo) {
      localStorage.setItem('scopeGuard_project', JSON.stringify(project));
      localStorage.setItem('scopeGuard_changes', JSON.stringify(changes));
      localStorage.setItem('scopeGuard_isDemo', 'false');
    }
  }, [project, changes, isDemo]);

  const handleStartFresh = () => {
    const clientName = prompt('Client name:');
    if (!clientName) return;
    
    const projectName = prompt('Project name:');
    if (!projectName) return;
    
    const scopeDescription = prompt('Brief scope description:');
    if (!scopeDescription) return;
    
    const agreedPrice = parseFloat(prompt('Agreed price ($):') || '0');
    if (!agreedPrice || agreedPrice <= 0) return;
    
    const agreedHours = parseFloat(prompt('Agreed hours:') || '0');
    if (!agreedHours || agreedHours <= 0) return;

    const newProject: Project = {
      clientName,
      projectName,
      scopeDescription,
      agreedPrice,
      agreedHours,
    };
    
    setProject(newProject);
    setChanges([]);
    setIsDemo(false);
  };

  const handleAddChange = (e: React.FormEvent) => {
    e.preventDefault();

    const defaultRate = project.agreedPrice / project.agreedHours;
    const newChange: ChangeRequest = {
      id: Date.now().toString(),
      description: changeDescription,
      hours: parseFloat(changeHours),
      rate: changeRate ? parseFloat(changeRate) : defaultRate,
      date: new Date().toISOString().split('T')[0],
    };

    setChanges([...changes, newChange]);
    setChangeDescription('');
    setChangeHours('');
    setChangeRate('');
  };

  const handleDeleteChange = (id: string) => {
    setChanges(changes.filter(change => change.id !== id));
  };

  const calculateTotals = () => {
    const totalChangeHours = changes.reduce((sum, change) => sum + change.hours, 0);
    const totalChangeCost = changes.reduce((sum, change) => sum + (change.hours * change.rate), 0);
    const originalPrice = project.agreedPrice;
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
    const doc = new jsPDF();
    const totals = calculateTotals();

    // Header
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('CHANGE ORDER', 105, 25, { align: 'center' });

    // Project Details
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Project Details', 20, 45);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Client: ${project.clientName}`, 20, 55);
    doc.text(`Project: ${project.projectName}`, 20, 62);
    doc.text(`Original Scope: ${project.scopeDescription}`, 20, 69, { maxWidth: 170 });
    doc.text(`Agreed Price: $${project.agreedPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 20, 82);
    doc.text(`Agreed Hours: ${project.agreedHours}`, 20, 89);

    // Changes Table Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Change Requests', 20, 105);
    
    // Table headers
    doc.setFontSize(9);
    doc.text('Date', 20, 115);
    doc.text('Description', 45, 115);
    doc.text('Hours', 135, 115);
    doc.text('Rate', 155, 115);
    doc.text('Cost', 175, 115);
    
    // Line under headers
    doc.line(20, 117, 195, 117);

    let yPosition = 125;
    doc.setFont('helvetica', 'normal');
    
    changes.forEach((change) => {
      const cost = change.hours * change.rate;
      
      doc.text(change.date, 20, yPosition);
      
      // Handle long descriptions with text wrapping
      const descLines = doc.splitTextToSize(change.description, 85);
      doc.text(descLines[0], 45, yPosition);
      
      doc.text(change.hours.toString(), 135, yPosition);
      doc.text(`$${change.rate.toFixed(2)}`, 155, yPosition);
      doc.text(`$${cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 175, yPosition);
      
      yPosition += 8;

      // Add new page if needed
      if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
      }
    });

    // Summary section
    yPosition += 8;
    doc.line(20, yPosition, 195, yPosition);
    yPosition += 10;
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Summary', 20, yPosition);
    yPosition += 10;
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Original Contract Amount:`, 20, yPosition);
    doc.text(`$${totals.originalPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 175, yPosition, { align: 'right' });
    yPosition += 7;
    
    doc.text(`Additional Changes:`, 20, yPosition);
    doc.text(`$${totals.totalChangeCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 175, yPosition, { align: 'right' });
    yPosition += 10;
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`TOTAL AMOUNT DUE:`, 20, yPosition);
    doc.text(`$${totals.totalPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 175, yPosition, { align: 'right' });

    // Signature lines
    yPosition += 25;
    if (yPosition > 240) {
      doc.addPage();
      yPosition = 30;
    }
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Client Approval:', 20, yPosition);
    doc.line(55, yPosition, 120, yPosition);
    doc.text('Date:', 130, yPosition);
    doc.line(145, yPosition, 190, yPosition);

    // Save
    const filename = `Change_Order_${project.projectName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(filename);
  };

  const totals = calculateTotals();
  const hourlyRate = project.agreedPrice / project.agreedHours;

  return (
    <Paywall appName="scope-guard" bookingUrl="https://cal.com/honeyb/30min" stripeLink="https://buy.stripe.com/3cI9ASboO2dH1TS6Ir5AQ00">
    <div className="min-h-screen bg-gray-950">
      {/* Top bar */}
      <header className="border-b border-gray-800 bg-gray-900 sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-bold text-white">Scope Guard</h1>
              <div className="hidden sm:block text-sm text-gray-400">
                Track scope creep. Generate change orders. Stop losing money.
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={exportToPDF}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
              >
                Export PDF
              </button>
              <button
                onClick={handleStartFresh}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm font-medium rounded-lg border border-gray-700 transition-colors"
              >
                Start Fresh
              </button>
            </div>
          </div>
          <div className="sm:hidden mt-2 text-xs text-gray-400">
            Track scope creep. Generate change orders.
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {isDemo && (
          <div className="mb-4 px-4 py-3 bg-indigo-900/30 border border-indigo-700/50 rounded-lg text-sm text-indigo-300">
            <strong>👋 Demo mode:</strong> This is pre-loaded data so you can see how it works. Click &quot;Start Fresh&quot; to use your own project.
          </div>
        )}

        {/* Stats row - Above the fold */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-900 rounded-lg p-5 border border-gray-800">
            <div className="text-sm text-gray-400 mb-1">Original Budget</div>
            <div className="text-3xl font-bold text-white">
              ${totals.originalPrice.toLocaleString()}
            </div>
          </div>
          
          <div className="bg-gray-900 rounded-lg p-5 border border-gray-800">
            <div className="text-sm text-gray-400 mb-1">Scope Creep Total</div>
            <div className="text-3xl font-bold text-orange-500">
              ${totals.totalChangeCost.toLocaleString()}
            </div>
          </div>
          
          <div className="bg-gray-900 rounded-lg p-5 border border-gray-800 relative">
            <div className="text-sm text-gray-400 mb-1">New Total</div>
            <div className="text-3xl font-bold text-indigo-400">
              ${totals.totalPrice.toLocaleString()}
            </div>
            {totals.percentageOver > 0 && (
              <div className={`absolute top-3 right-3 ${getBadgeColor(totals.percentageOver)} text-white text-xs font-bold px-2 py-1 rounded`}>
                +{totals.percentageOver.toFixed(0)}%
              </div>
            )}
          </div>
        </div>

        {/* Project info */}
        <div className="bg-gray-900 rounded-lg p-5 border border-gray-800 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-gray-400">Client</div>
              <div className="font-semibold text-white">{project.clientName}</div>
            </div>
            <div>
              <div className="text-gray-400">Project</div>
              <div className="font-semibold text-white">{project.projectName}</div>
            </div>
            <div className="sm:col-span-2">
              <div className="text-gray-400 mb-1">Original Scope</div>
              <div className="text-gray-300">{project.scopeDescription}</div>
            </div>
            <div>
              <div className="text-gray-400">Rate</div>
              <div className="font-semibold text-white">${hourlyRate.toFixed(2)}/hour</div>
            </div>
          </div>
        </div>

        {/* Change request form - Always visible */}
        <div className="bg-gray-900 rounded-lg p-5 border border-gray-800 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Add Change Request</h2>
          <form onSubmit={handleAddChange}>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6">
                <input
                  type="text"
                  value={changeDescription}
                  onChange={(e) => setChangeDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm text-white bg-gray-800 placeholder-gray-500"
                  placeholder="Description (e.g., Add contact form)"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={changeHours}
                  onChange={(e) => setChangeHours(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm text-white bg-gray-800 placeholder-gray-500"
                  placeholder="Hours"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={changeRate}
                  onChange={(e) => setChangeRate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm text-white bg-gray-800 placeholder-gray-500"
                  placeholder="$/hr"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  Add
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Change log */}
        {changes.length > 0 && (
          <div className="bg-gray-900 rounded-lg border border-gray-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-800 bg-gray-900">
              <h2 className="text-lg font-semibold text-white">Change Log</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-900 border-b border-gray-800">
                  <tr>
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Hours
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Rate
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Cost
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Running Total
                    </th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {changes.map((change, index) => {
                    const cost = change.hours * change.rate;
                    const runningTotal = changes
                      .slice(0, index + 1)
                      .reduce((sum, c) => sum + (c.hours * c.rate), 0);
                    
                    return (
                      <tr key={change.id} className="hover:bg-gray-800/50 transition-colors">
                        <td className="px-5 py-4 text-sm text-gray-300 whitespace-nowrap">
                          {change.date}
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-300">
                          {change.description}
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-300 whitespace-nowrap">
                          {change.hours}
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-300 whitespace-nowrap">
                          ${change.rate.toFixed(2)}
                        </td>
                        <td className="px-5 py-4 text-sm font-semibold text-white whitespace-nowrap">
                          ${cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-5 py-4 text-sm font-semibold text-indigo-400 whitespace-nowrap">
                          ${runningTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-5 py-4 text-sm text-right">
                          <button
                            onClick={() => handleDeleteChange(change.id)}
                            className="text-gray-500 hover:text-red-400 transition-colors"
                            title="Delete"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Tip Section */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-12">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 text-center">
          <p className="text-gray-300 text-sm mb-1">Scope Guard saved you from scope creep?</p>
          <p className="text-gray-500 text-xs mb-4">This tool is free forever. Tips keep it alive.</p>
          <a
            href="https://paypal.me/cellocordova"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            Tip the Creator
          </a>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-800 mt-8 py-6 bg-gray-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center text-xs text-gray-500">
          Free forever. No signup. No tracking. Built for freelancers.
        </div>
        <div className="text-center py-4">
          <a href="https://cal.com/honeyb/30min" target="_blank" rel="noopener noreferrer" className="text-gray-500 text-sm hover:text-gray-300 transition-colors">
            Need something more custom? Book a free call →
          </a>
        </div>
      </footer>
    </div>
    </Paywall>
  );
}
