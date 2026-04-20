import crypto from 'crypto';

export function calculateHash(index, prevHash, timestamp, data) {
  return crypto.createHash('sha256').update(index + prevHash + timestamp + JSON.stringify(data)).digest('hex');
}

export function ensureGenesisBlock(chain, examId) {
  if (!chain || chain.length === 0) {
    const genesis = {
      index: 0,
      timestamp: Date.now(),
      data: { type: "GENESIS", examId: examId },
      prevHash: "0",
      status: "VALID"
    };
    genesis.hash = calculateHash(genesis.index, genesis.prevHash, genesis.timestamp, genesis.data);
    return [genesis];
  }
  return chain;
}

export function addBlock(chain, data) {
  const lastBlock = chain[chain.length - 1];
  const newBlock = {
    index: chain.length,
    timestamp: Date.now(),
    data: data,
    prevHash: lastBlock ? lastBlock.hash : "0",
    status: "VALID"
  };
  newBlock.hash = calculateHash(newBlock.index, newBlock.prevHash, newBlock.timestamp, newBlock.data);
  chain.push(newBlock);
  return newBlock;
}

export function tamperBlock(chain, blockIndex, newAnswers) {
  if (blockIndex <= 0 || blockIndex >= chain.length) return false;
  
  // Modify data
  chain[blockIndex].data.answers = newAnswers;
  chain[blockIndex].status = "MODIFIED";
  
  // Recalculate hash (breaks cryptographic link with next block)
  chain[blockIndex].hash = calculateHash(
    chain[blockIndex].index,
    chain[blockIndex].prevHash,
    chain[blockIndex].timestamp,
    chain[blockIndex].data
  );
  
  // Log Teacher correction
  addBlock(chain, {
    type: "TEACHER_CORRECTION",
    message: "Teacher tampered with answer",
    originalBlockIndex: blockIndex
  });
  
  return true;
}
