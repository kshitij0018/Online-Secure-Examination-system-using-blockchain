import { useState, useEffect } from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import { apiGet } from '../utils/api';

const BlockchainExplorer = () => {
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [chain, setChain] = useState([]);
  const [brokenLinks, setBrokenLinks] = useState([]);

  useEffect(() => {
    const fetchExams = async () => {
      try {
            const data = await apiGet('/api/exams');
        if (data.success) {
           setExams(data.exams);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchExams();
  }, []);

  useEffect(() => {
    if (selectedExamId) {
      fetchBlockchain(selectedExamId);
    }
  }, [selectedExamId]);

  const fetchBlockchain = async (examId) => {
    try {
         const data = await apiGet(`/api/blockchain/${examId}`);
      if (data.success) {
        setChain(data.blockchain);
        validateChain(data.blockchain);
      } else {
        setChain([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const validateChain = async (blockchain) => {
    const broken = [];
    for (let i = 1; i < blockchain.length; i++) {
        const currentBlock = blockchain[i];
        const prevBlock = blockchain[i - 1];
        
        if (currentBlock.status === 'MODIFIED') {
           broken.push(i);
        } else if (currentBlock.prevHash !== prevBlock.hash) {
           broken.push(i);
        }
    }
    setBrokenLinks(broken);
  };

  return (
    <div>
      <h1 className="text-3xl mb-6">Cryptographic Ledger</h1>
      
      {!selectedExamId ? (
         <div>
            <p className="text-secondary mb-4">Select an exam to view its dedicated blockchain.</p>
            <div className="grid md:grid-cols-2">
               {exams.map(exam => (
                  <div key={exam.id} className="glass-panel" style={{ cursor: 'pointer' }} onClick={() => setSelectedExamId(exam.id)}>
                     <h3 className="text-xl mb-1">{exam.title}</h3>
                     <p className="text-sm text-secondary">{exam.subject}</p>
                     <p className="text-xs text-accent-primary mt-2 flex items-center gap-1">View Chain →</p>
                  </div>
               ))}
               {exams.length === 0 && <p>No exams available.</p>}
            </div>
         </div>
      ) : (
         <div>
            <div className="flex items-center gap-4 mb-6">
               <button className="btn secondary" onClick={() => { setSelectedExamId(null); setChain([]); }}>← Back to Exams</button>
               <h2 className="text-xl mb-0">Chain: {exams.find(e => e.id === selectedExamId)?.title}</h2>
            </div>
            
            {brokenLinks.length > 0 && (
               <div className="alert alert-danger mb-6">
                  <strong>WARNING: Blockchain Integrity Compromised!</strong> Cryptographic links are broken at blocks: {brokenLinks.join(', ')}
               </div>
            )}

            {chain.length === 0 ? (
               <p className="text-secondary">No blocks found in this ledger yet.</p>
            ) : (
               <div className="grid gap-6" style={{gridTemplateColumns: 'minmax(0, 1fr)'}}>
                 {chain.map((block, i) => {
                    const isBroken = brokenLinks.includes(i) || block.status === 'MODIFIED';
                    return (
                      <div key={i} className="" style={{ position: 'relative' }}>
                         {i > 0 && (
                            <div style={{ position: 'absolute', top: '-1.5rem', left: '2rem', width: '2px', height: '1.5rem', background: isBroken ? 'var(--danger)' : 'var(--success)' }}></div>
                         )}
                         
                         <div className={`glass-panel`} style={{ borderColor: isBroken ? 'var(--danger)' : (i === 0 ? 'var(--bg-secondary)' : 'var(--success)'), position: 'relative' }}>
                            
                            <div className="flex justify-between items-start mb-4">
                               <div>
                                  <h3 className="text-xl mb-1 flex items-center gap-2">
                                     Block #{block.index} 
                                     {isBroken ? <XCircle size={18} className="text-danger"/> : <CheckCircle size={18} className="text-success"/>}
                                  </h3>
                                  <span className="text-xs text-secondary">{new Date(block.timestamp).toLocaleString()}</span>
                               </div>
                               
                               {block.type === 'TEACHER_CORRECTION' && (
                                  <span className="badge ENDED">TEACHER ACTION</span>
                               )}
                               {block.type === 'GENESIS' && (
                                  <span className="badge">GENESIS BLOCK</span>
                               )}
                            </div>

                            <div className="p-3 mb-2" style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '4px', fontSize: '0.85rem' }}>
                               <span className="text-secondary">Previous Hash:</span><br/>
                               <span className="font-mono text-xs" style={{ wordBreak: 'break-all'}}>{block.prevHash}</span>
                            </div>

                            <div className="p-3 mb-4" style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '4px', fontSize: '0.85rem' }}>
                               <span className="text-secondary">Data Payload:</span>
                               <pre className="mt-1" style={{ fontSize: '0.8rem', color: isBroken ? 'var(--danger)' : 'var(--text-primary)' }}>{JSON.stringify(block.data, null, 2)}</pre>
                            </div>

                            <div className="p-3" style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '4px', fontSize: '0.85rem' }}>
                               <span className="text-secondary">Signature (Hash):</span><br/>
                               <span className="font-mono text-xs text-accent-primary" style={{ wordBreak: 'break-all'}}>{block.hash}</span>
                            </div>
                         </div>
                      </div>
                    );
                 })}
               </div>
            )}
         </div>
      )}
    </div>
  );
};

export default BlockchainExplorer;
