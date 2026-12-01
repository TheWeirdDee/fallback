// ABIs for the X Layer TapeOut contracts Fallback touches. Selectors were cross-checked against deployed bytecode
// (cast selectors) and exercised end to end on a fork (evidence/fork). Reads in the verifier go through the pinned
// TapeKit kernel; viem is used for publishing and for the cross-check read path.
import { parseAbi } from 'viem';

export const registryAbi = parseAbi([
  'function putFile(address container,string path,string contentType,bytes32 sha256Hash,bytes data)',
  'function appendChunk(address container,string path,uint256 expectIndex,bytes data)',
  'function removeFile(address container,string path)',
  'function setFallback(address container,string path)',
  'function fileInfo(address container,string path) view returns (uint32 size,string contentType,bytes32 sha256Hash,uint40 updatedAt,uint256 chunkCount)',
  'function read(address container,string path) view returns (bytes)',
  'function pathCount(address container) view returns (uint256)',
  'function pathsRange(address container,uint256 from,uint256 n) view returns (string[])',
  'function fallbackPath(address container) view returns (string)',
  'event FileSet(address indexed container,string path,uint32 size,bytes32 sha256Hash,string contentType)',
]);

export const openerAbi = parseAbi([
  'function open(address circuits,uint256 id) payable returns (address)',
  'function FEE() view returns (uint256)',
  'function accountOf(address circuits,uint256 id) view returns (address)',
  'function isOpened(address circuits,uint256 id) view returns (bool)',
]);

export const bindingAbi = parseAbi([
  'function bind(string name,address container,uint256 months) payable',
  'function monthlyFee() view returns (uint256)',
  'function isContainerLive(address container) view returns (bool)',
  'function isLive(string name,address container) view returns (bool)',
]);

export const circuitsAbi = parseAbi([
  'function tapeout(bytes nl,uint32 nIn,uint32 nOut) payable returns (uint256 id)',
  'function TAPEOUT_FEE() view returns (uint256)',
  'function ownerOf(uint256 tokenId) view returns (address)',
  'function transistors() view returns (address)',
  'event TapedOut(uint256 indexed circuitId,address indexed author,uint32 gateCount,uint32 nState)',
]);

export const transistorsAbi = parseAbi([
  'function mint(uint256 id,uint256 amount) payable',
  'function protocolFee() view returns (uint256)',
  'function mintPrice() view returns (uint256)',
  'function supplyCap() view returns (uint256)',
  'function minted() view returns (uint256)',
]);

export const factoryAbi = parseAbi(['function cpuAt(uint256 i) view returns (address)', 'function cpuCount() view returns (uint256)', 'function isCPU(address) view returns (bool)']);

/** SiteRegistry chunk size and per-file ceiling (TapeKit SPEC Appendix B.5). */
export const CHUNK_MAX = 24_000;
export const MAX_CHUNKS = 350;
