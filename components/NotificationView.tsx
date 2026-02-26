import React, { useState, useEffect } from 'react';
import { Send, MessageSquare, Sparkles, AlertTriangle, Check, Clock, History, Smartphone, Mail, Bell, Calendar, X, ShieldCheck, Siren, Phone, HeartPulse, MapPin, FileText } from 'lucide-react';
import { draftParentNotification } from '../services/aiAssistService';
import { MOCK_BUSES } from '../constants';
import { Student } from '../types';
import toast from 'react-hot-toast';

// Mock Data
const TEMPLATES = [
  { id: 't1', label: 'Bus Breakdown', type: 'emergency', text: 'Bus [BUS_ID] has experienced a mechanical failure near [LOCATION]. A replacement bus has been dispatched. ETA: [TIME].' },
  { id: 't2', label: 'Heavy Traffic', type: 'delay', text: 'Due to heavy congestion on [ROAD_NAME], Route [ROUTE_ID] is running approximately [MINUTES] late.' },
  { id: 't3', label: 'Weather Alert', type: 'emergency', text: 'Due to severe weather conditions, school will be [ACTION] today. Please check your email for details.' },
  { id: 't4', label: 'Event Reminder', type: 'reminder', text: 'Reminder: [EVENT_NAME] is scheduled for tomorrow at [TIME].' },
];

const MOCK_HISTORY = [
  { id: 1, type: 'delay', message: 'Route 101 is delayed by 15 mins due to traffic.', target: 'Route 101', sentAt: '10 mins ago', status: 'Delivered', channels: ['SMS', 'Push'] },
  { id: 2, type: 'emergency', message: 'School closing early at 1 PM today due to power outage.', target: 'All Parents', sentAt: '2 hours ago', status: 'Delivered', channels: ['SMS', 'Email', 'Push'] },
  { id: 3, type: 'reminder', message: 'Parent-Teacher meeting tomorrow at 9 AM.', target: 'Grade 5', sentAt: 'Yesterday', status: 'Delivered', channels: ['Email'] },
];

interface NotificationViewProps {
    students: Student[];
}

const NotificationView: React.FC<NotificationViewProps> = ({ students }) => {
  const [isSOSMode, setIsSOSMode] = useState(false);
  
  // Standard Notification State
  const [type, setType] = useState<'delay' | 'emergency' | 'reminder'>('delay');
  const [route, setRoute] = useState('All Parents');
  const [details, setDetails] = useState('');
  const [generatedMessage, setGeneratedMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [channels, setChannels] = useState({ sms: true, push: true, email: false });
  const [history, setHistory] = useState(MOCK_HISTORY);

  // Emergency Mode State
  const [selectedBusId, setSelectedBusId] = useState(MOCK_BUSES[0].id);
  const [emergencyStatus, setEmergencyStatus] = useState<string | null>(null);

  // Helper to get selected bus details
  const selectedBusData = MOCK_BUSES.find(b => b.id === selectedBusId);

  const handleGenerate = async () => {
    if (!details) {
        toast.error("Please enter some details or select a template.");
        return;
    }
    setIsGenerating(true);
    const draft = await draftParentNotification(type, route, details);
    setGeneratedMessage(draft || details); 
    setIsGenerating(false);
    toast.success("Draft generated!");
  };

  const handleSend = () => {
    if (!generatedMessage) return;
    
    const activeChannels = Object.entries(channels).filter(([_, active]) => active).map(([name]) => name.toUpperCase());
    
    if (activeChannels.length === 0) {
        toast.error("Please select at least one delivery channel.");
        return;
    }

    toast.promise(
        new Promise((resolve) => {
            setTimeout(() => {
                const newLog = {
                    id: Date.now(),
                    type,
                    message: generatedMessage,
                    target: route,
                    sentAt: 'Just now',
                    status: 'Queued',
                    channels: activeChannels
                };
                setHistory([newLog, ...history]);
                resolve(true);
            }, 1500);
        }),
        {
            loading: 'Broadcasting alert...',
            success: 'Alert queued for delivery!',
            error: 'Failed to send.',
        }
    );
  };

  const handleEmergencyDispatch = (service: 'AMBULANCE' | 'POLICE' | 'FIRE') => {
      if (!selectedBusData) return;

      setEmergencyStatus(`Connecting to ${service} Dispatch...`);
      
      // Simulate Dispatch Connection
      setTimeout(() => {
          setEmergencyStatus(`Connected to ${service}. Transmitting GPS: ${selectedBusData.coordinates.x}, ${selectedBusData.coordinates.y}...`);
          
          setTimeout(() => {
              setEmergencyStatus(`${service} Dispatched to ${selectedBusData.nextStop}. ETA: 6 mins.`);
              toast.success(`${service} has been dispatched to Bus ${selectedBusData.id}`, { duration: 5000, icon: '🚨' });
              
              // Auto-log to history
              const newLog = {
                  id: Date.now(),
                  type: 'emergency',
                  message: `CRITICAL: ${service} dispatched to Bus ${selectedBusData.id}. Driver: ${selectedBusData.driverName}.`,
                  target: 'Emergency Services',
                  sentAt: 'Just now',
                  status: 'Active Incident',
                  channels: ['VOIP', 'GPS']
              };
              setHistory([newLog, ...history]);

              // Auto-draft parent message
              setIsSOSMode(false); // Switch back to compose
              setType('emergency');
              setRoute(`Route ${selectedBusData.route}`);
              setDetails(`Emergency situation reported on Bus ${selectedBusData.id}. ${service} has been called. Students are safe.`);
              setGeneratedMessage(`URGENT: An incident has occurred on Bus ${selectedBusData.id}. Emergency services have been dispatched as a precaution. We will provide updates shortly.`);
              
          }, 2500);
      }, 1500);
  };

  const applyTemplate = (template: typeof TEMPLATES[0]) => {
      setType(template.type as any);
      setDetails(template.text);
      setGeneratedMessage(''); 
      toast('Template applied. Edit details before generating.', { icon: '📝' });
  };

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-6rem)] flex flex-col">
      <div className="mb-6 flex justify-between items-end">
        <div>
            <h1 className="text-2xl font-bold text-slate-800">Broadcast Command Center</h1>
            <p className="text-slate-500">Manage emergency alerts and parent communications.</p>
        </div>
        <div className="flex gap-2">
            <button 
                onClick={() => setIsSOSMode(!isSOSMode)}
                className={`px-4 py-2 rounded-lg font-bold transition-all shadow-md flex items-center gap-2 ${
                    isSOSMode 
                    ? 'bg-slate-200 text-slate-600 hover:bg-slate-300' 
                    : 'bg-red-600 text-white hover:bg-red-700 animate-pulse'
                }`}
            >
                {isSOSMode ? <X size={18}/> : <Siren size={18}/>}
                {isSOSMode ? 'Exit Emergency Mode' : 'EMERGENCY SOS'}
            </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        
        {/* LEFT COLUMN: COMPOSE or SOS (Span 5) */}
        <div className="lg:col-span-5 bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col overflow-hidden transition-all duration-500 relative">
            
            {isSOSMode ? (
                // --- SOS INTERFACE ---
                <div className="absolute inset-0 bg-red-50 z-20 flex flex-col">
                    <div className="p-4 bg-red-600 text-white flex justify-between items-center shadow-md">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <AlertTriangle size={24} className="animate-bounce"/> CRITICAL INCIDENT RESPONSE
                        </h3>
                    </div>
                    
                    <div className="p-6 flex-1 overflow-y-auto space-y-6">
                        <div className="bg-white p-4 rounded-xl border-2 border-red-100 shadow-sm">
                            <label className="block text-xs font-bold text-red-600 uppercase mb-2">Select Affected Unit</label>
                            <select 
                                value={selectedBusId}
                                onChange={(e) => setSelectedBusId(e.target.value)}
                                className="w-full p-3 rounded-lg border border-red-200 bg-red-50 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-red-500"
                            >
                                {MOCK_BUSES.map(bus => (
                                    <option key={bus.id} value={bus.id}>Bus {bus.id} - {bus.route} ({bus.driverName})</option>
                                ))}
                            </select>
                            {selectedBusData && (
                                <div className="mt-3 text-xs text-slate-500 flex items-center gap-2">
                                    <MapPin size={14} /> Last Known Location: {selectedBusData.nextStop} area
                                </div>
                            )}
                        </div>

                        <div className="space-y-3">
                            <p className="text-sm font-bold text-slate-700 text-center uppercase tracking-widest">One-Touch Dispatch</p>
                            
                            <button 
                                onClick={() => handleEmergencyDispatch('AMBULANCE')}
                                className="w-full py-4 bg-white border-2 border-red-500 rounded-xl shadow-sm hover:bg-red-600 hover:text-white transition-all group flex items-center px-6"
                            >
                                <div className="p-2 bg-red-100 text-red-600 rounded-full group-hover:bg-white group-hover:text-red-600">
                                    <HeartPulse size={24} />
                                </div>
                                <div className="ml-4 text-left">
                                    <div className="font-black text-lg">MEDICAL EMERGENCY</div>
                                    <div className="text-xs opacity-70">Request Ambulance & Paramedics</div>
                                </div>
                            </button>

                            <button 
                                onClick={() => handleEmergencyDispatch('POLICE')}
                                className="w-full py-4 bg-white border-2 border-blue-500 rounded-xl shadow-sm hover:bg-blue-600 hover:text-white transition-all group flex items-center px-6"
                            >
                                <div className="p-2 bg-blue-100 text-blue-600 rounded-full group-hover:bg-white group-hover:text-blue-600">
                                    <ShieldCheck size={24} />
                                </div>
                                <div className="ml-4 text-left">
                                    <div className="font-black text-lg">POLICE ASSISTANCE</div>
                                    <div className="text-xs opacity-70">Accident / Security Threat</div>
                                </div>
                            </button>

                            <button 
                                onClick={() => handleEmergencyDispatch('FIRE')}
                                className="w-full py-4 bg-white border-2 border-orange-500 rounded-xl shadow-sm hover:bg-orange-600 hover:text-white transition-all group flex items-center px-6"
                            >
                                <div className="p-2 bg-orange-100 text-orange-600 rounded-full group-hover:bg-white group-hover:text-orange-600">
                                    <AlertTriangle size={24} />
                                </div>
                                <div className="ml-4 text-left">
                                    <div className="font-black text-lg">FIRE / RESCUE</div>
                                    <div className="text-xs opacity-70">Mechanical Failure / Fire</div>
                                </div>
                            </button>
                        </div>

                        {emergencyStatus && (
                            <div className="bg-slate-900 text-green-400 font-mono p-4 rounded-lg text-xs border border-green-900 shadow-inner">
                                <p className="animate-pulse"> {emergencyStatus}</p>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                // --- STANDARD INTERFACE ---
                <>
                    <div className="p-4 border-b border-slate-100 bg-slate-50">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                            <MessageSquare size={18} className="text-blue-500" />
                            Compose New Alert
                        </h3>
                    </div>
                    
                    <div className="p-6 overflow-y-auto flex-1 space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Alert Priority</label>
                                <select 
                                    className="w-full p-2.5 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                    value={type}
                                    onChange={(e) => setType(e.target.value as any)}
                                >
                                    <option value="delay">⚠️ Delay / Traffic</option>
                                    <option value="emergency">🚨 Emergency / Critical</option>
                                    <option value="reminder">📅 General Reminder</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Recipient Group</label>
                                <select 
                                    className="w-full p-2.5 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                    value={route}
                                    onChange={(e) => setRoute(e.target.value)}
                                >
                                    <option>All Parents</option>
                                    <option>Route 101 (North)</option>
                                    <option>Route 102 (South)</option>
                                    <option>Route 103 (East)</option>
                                    <option>Grade 5 Only</option>
                                    <optgroup label="Individual Students">
                                        {students.map(s => (
                                            <option key={s.id} value={`Parent of ${s.name}`}>
                                                {s.name} ({s.id})
                                            </option>
                                        ))}
                                    </optgroup>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Quick Templates</label>
                            <div className="flex flex-wrap gap-2">
                                {TEMPLATES.map(t => (
                                    <button 
                                        key={t.id}
                                        onClick={() => applyTemplate(t)}
                                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-medium transition-colors border border-slate-200"
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                                Message Context <span className="text-slate-400 font-normal normal-case">(AI will refine this)</span>
                            </label>
                            <textarea 
                                className="w-full p-4 rounded-xl border border-slate-200 h-40 focus:ring-2 focus:ring-blue-500 outline-none resize-none text-sm leading-relaxed"
                                placeholder="Enter key details here (e.g., 'Bus 5 broke down at Main St, waiting for mechanic')..."
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                            ></textarea>
                        </div>

                        <button 
                            onClick={handleGenerate}
                            disabled={isGenerating || !details}
                            className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-blue-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {isGenerating ? (
                                <>
                                    <Sparkles size={18} className="animate-spin" /> Generating Draft...
                                </>
                            ) : (
                                <>
                                    <FileText size={18} /> Generate Draft
                                </>
                            )}
                        </button>
                    </div>
                </>
            )}
        </div>

        {/* MIDDLE COLUMN: PREVIEW & CHANNELS (Span 4) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Live Preview Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col flex-1 overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Smartphone size={18} className="text-slate-500" />
                        Live Preview
                    </h3>
                </div>
                <div className="p-6 flex-1 bg-slate-100 flex flex-col items-center justify-center">
                    {!generatedMessage ? (
                         <div className="text-center text-slate-400 max-w-xs">
                             <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm border border-slate-200">
                                 <MessageSquare size={24} className="opacity-50"/>
                             </div>
                             <p className="text-sm">Content pending. Use the compose tool to generate a message.</p>
                         </div>
                    ) : (
                        <div className="w-full max-w-xs bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-300">
                             <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 flex items-center gap-2">
                                <div className="w-6 h-6 rounded-md bg-blue-600 flex items-center justify-center text-white">
                                    <ShieldCheck size={14} />
                                </div>
                                <span className="text-xs font-bold text-slate-700">SafeRoute Alert</span>
                                <span className="text-[10px] text-slate-400 ml-auto">Now</span>
                             </div>
                             <div className="p-4">
                                 <p className="text-sm text-slate-800 leading-relaxed font-medium">
                                     {generatedMessage}
                                 </p>
                             </div>
                        </div>
                    )}
                </div>
                
                {/* Controls */}
                <div className="p-4 bg-white border-t border-slate-100">
                     <div className="mb-4">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Delivery Channels</label>
                        <div className="flex gap-2">
                            <button 
                                onClick={() => setChannels({...channels, sms: !channels.sms})}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-2 ${channels.sms ? 'bg-green-50 border-green-200 text-green-700' : 'bg-white border-slate-200 text-slate-400'}`}
                            >
                                <Smartphone size={14} /> SMS
                            </button>
                            <button 
                                onClick={() => setChannels({...channels, push: !channels.push})}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-2 ${channels.push ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-400'}`}
                            >
                                <Bell size={14} /> Push
                            </button>
                            <button 
                                onClick={() => setChannels({...channels, email: !channels.email})}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-2 ${channels.email ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-400'}`}
                            >
                                <Mail size={14} /> Email
                            </button>
                        </div>
                     </div>

                     <div className="flex gap-3">
                         <button 
                            onClick={() => { setGeneratedMessage(''); setDetails(''); }}
                            className="px-4 py-2 text-slate-500 hover:text-slate-700 font-medium text-sm"
                         >
                            Discard
                         </button>
                         <button 
                            onClick={handleSend}
                            disabled={!generatedMessage}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg py-2 font-bold shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none"
                         >
                             <Send size={16} /> Broadcast Now
                         </button>
                     </div>
                </div>
            </div>
        </div>

        {/* RIGHT COLUMN: HISTORY (Span 3) */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <History size={18} className="text-slate-500" />
                    Broadcast History
                </h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {history.map((item) => (
                    <div key={item.id} className={`p-3 rounded-lg border bg-white transition-colors group ${item.type === 'emergency' ? 'border-red-200 bg-red-50' : 'border-slate-100 hover:border-blue-100'}`}>
                        <div className="flex justify-between items-start mb-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                                item.type === 'emergency' ? 'bg-red-200 text-red-800' : 
                                item.type === 'delay' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                                {item.type}
                            </span>
                            <span className="text-[10px] text-slate-400">{item.sentAt}</span>
                        </div>
                        <p className="text-xs text-slate-700 line-clamp-2 mb-2 font-medium">{item.message}</p>
                        <div className="flex justify-between items-center pt-2 border-t border-slate-200/50">
                            <div className="flex gap-1">
                                {item.channels.map(c => (
                                    <span key={c} title={c} className="w-5 h-5 rounded bg-white border border-slate-200 flex items-center justify-center text-slate-500 text-[10px] font-bold">
                                        {c.charAt(0)}
                                    </span>
                                ))}
                            </div>
                            <span className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                                <Check size={10} /> {item.status}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>

      </div>
    </div>
  );
};

export default NotificationView;