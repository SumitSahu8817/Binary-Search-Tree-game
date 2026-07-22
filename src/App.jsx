import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, Pause, SkipForward, SkipBack, Plus, Trash, Search, 
  RefreshCw, Download, Upload, Info, Trophy, Gamepad2, 
  BookOpen, Heart, Sun, Moon, AlertCircle, Shuffle, 
  RotateCcw, ChevronRight, Sliders
} from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import './App.css';
import { sounds } from './soundEffects';
import * as bst from './bstUtils';

// Pseudo-codes for active operations
const PSEUDO_CODES = {
  search: [
    "function search(node, target):",
    "  if node is null: return null",
    "  if node.value == target: return node",
    "  if target < node.value:",
    "    return search(node.left, target)",
    "  else:",
    "    return search(node.right, target)"
  ],
  insert: [
    "function insert(node, value):",
    "  if node is null: return new Node(value)",
    "  if value == node.value: return error // No duplicates",
    "  if value < node.value:",
    "    node.left = insert(node.left, value)",
    "  else:",
    "    node.right = insert(node.right, value)"
  ],
  delete: [
    "function deleteNode(node, value):",
    "  if node is null: return null",
    "  if value < node.value: node.left = deleteNode(node.left, value)",
    "  else if value > node.value: node.right = deleteNode(node.right, value)",
    "  else:",
    "    if node is leaf: return null",
    "    if node has one child: return child",
    "    // Case 3: Two children",
    "    successor = findMin(node.right)",
    "    node.value = successor.value",
    "    node.right = deleteNode(node.right, successor.value)",
    "  return node"
  ],
  traverse: [
    "function traverse(node):",
    "  if node is null: return",
    "  // For Inorder: Left -> Root -> Right",
    "  traverse(node.left)",
    "  visit(node)",
    "  traverse(node.right)"
  ]
};

const DEFAULT_TREE = {
  value: 20,
  id: 'root-node',
  left: {
    value: 10,
    id: 'left-10',
    left: { value: 5, id: 'left-5', left: null, right: null },
    right: { value: 15, id: 'right-15', left: null, right: null }
  },
  right: {
    value: 30,
    id: 'right-30',
    left: { value: 25, id: 'left-25', left: null, right: null },
    right: { value: 35, id: 'right-35', left: null, right: null }
  }
};

function App() {
  // App General State
  const [mode, setMode] = useState('sandbox'); // 'sandbox' | 'puzzles'
  const [theme, setTheme] = useState('dark'); // 'dark' | 'light'

  // Tree State (Sandbox)
  const [tree, setTree] = useState(DEFAULT_TREE);
  
  // Animation Control States
  const [traceSteps, setTraceSteps] = useState([]);
  const [currentStepIdx, setCurrentStepIdx] = useState(-1);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(1000); // ms per step
  const [activePseudo, setActivePseudo] = useState('insert');
  
  // Active step visual configurations
  const [highlightedNodeId, setHighlightedNodeId] = useState(null);
  const [successNodeId, setSuccessNodeId] = useState(null);
  const [errorNodeId, setErrorNodeId] = useState(null);
  const [pathHighlighted, setPathHighlighted] = useState([]);
  const [animMessage, setAnimMessage] = useState('Welcome! Select an operation below to animate.');
  const [activeLine, setActiveLine] = useState(-1);

  // Input States (Sandbox)
  const [inputValue, setInputValue] = useState('');

  // Canvas Drag & Pan Zoom State
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const canvasRef = useRef(null);

  // Puzzle Game States
  const [currentLevel, setCurrentLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [puzzleTree, setPuzzleTree] = useState(null);
  const [levelCompleted, setLevelCompleted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [puzzleMessage, setPuzzleMessage] = useState('');
  
  // Level-specific states
  const [level1Queue, setLevel1Queue] = useState([]);
  const [level1CurrentVal, setLevel1CurrentVal] = useState(null);
  const [level2Path, setLevel2Path] = useState([]);
  const [level3Sequence, setLevel3Sequence] = useState([]);
  const [level3Clicks, setLevel3Clicks] = useState([]);
  const [level4TargetNode, setLevel4TargetNode] = useState(null); // Node we want to delete
  const [level4SuccessorNode, setLevel4SuccessorNode] = useState(null); // The correct successor
  const [level5PivotNode, setLevel5PivotNode] = useState(null); // Unbalanced node

  // Playback timer ref
  const timerRef = useRef(null);

  // Theme Syncing
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Sync canvas size on mount / layout
  const resetPan = () => {
    setPan({ x: 0, y: 0 });
    setZoom(1);
  };

  // Sound Effects Activation Click
  const handleSoundClick = () => {
    sounds.init();
    sounds.playClick();
  };

  // Canvas dragging handlers
  const handleMouseDown = (e) => {
    if (e.target.tagName === 'circle' || e.target.tagName === 'text') return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleZoom = (direction) => {
    setZoom(prev => Math.min(Math.max(prev + direction * 0.1, 0.5), 2.5));
  };

  // Run a single trace step
  const applyTraceStep = useCallback((stepIdx) => {
    if (stepIdx < 0 || stepIdx >= traceSteps.length) return;
    const step = traceSteps[stepIdx];
    
    setHighlightedNodeId(step.highlightedNodeId || null);
    setSuccessNodeId(step.successNodeId || null);
    setErrorNodeId(step.errorNodeId || null);
    setPathHighlighted(step.path || []);
    setAnimMessage(step.message || '');
    setActiveLine(step.activeLine !== undefined ? step.activeLine : -1);

    if (step.successNodeId) {
      sounds.playSuccess();
      toast.success(step.message, { autoClose: 2000 });
    } else if (step.errorNodeId) {
      sounds.playError();
      toast.error(step.message, { autoClose: 3500 });
    } else {
      sounds.playClick();
    }
  }, [traceSteps]);

  // Animation Playback Effect
  useEffect(() => {
    if (isAnimating) {
      timerRef.current = setTimeout(() => {
        if (currentStepIdx < traceSteps.length - 1) {
          const nextIdx = currentStepIdx + 1;
          setCurrentStepIdx(nextIdx);
          applyTraceStep(nextIdx);
        } else {
          setIsAnimating(false);
          // Apply final tree state on sandbox completion
          if (traceSteps.length > 0 && mode === 'sandbox') {
            const lastStep = traceSteps[traceSteps.length - 1];
            if (!lastStep.errorNodeId) {
              setTree(lastStep.tree);
            }
          }
        }
      }, animationSpeed);
    }
    return () => clearTimeout(timerRef.current);
  }, [isAnimating, currentStepIdx, traceSteps, animationSpeed, applyTraceStep, mode]);

  // Sandbox Operation Runners
  const startSandboxAnimation = (steps, type) => {
    if (steps.length === 0) return;
    sounds.init();
    setIsAnimating(false);
    clearTimeout(timerRef.current);
    
    setTraceSteps(steps);
    setActivePseudo(type);
    setCurrentStepIdx(0);
    
    // Play first step immediately
    const firstStep = steps[0];
    setHighlightedNodeId(firstStep.highlightedNodeId || null);
    setSuccessNodeId(firstStep.successNodeId || null);
    setErrorNodeId(firstStep.errorNodeId || null);
    setPathHighlighted(firstStep.path || []);
    setAnimMessage(firstStep.message || '');
    setActiveLine(firstStep.activeLine !== undefined ? firstStep.activeLine : -1);
    
    setIsAnimating(true);
  };

  const handleSandboxInsert = () => {
    const val = parseInt(inputValue);
    if (isNaN(val)) return toast.warning("Please enter a valid integer.");
    setInputValue('');
    const steps = bst.generateInsertTrace(tree, val);
    startSandboxAnimation(steps, 'insert');
  };

  const handleSandboxSearch = () => {
    const val = parseInt(inputValue);
    if (isNaN(val)) return toast.warning("Please enter a valid integer.");
    setInputValue('');
    const steps = bst.generateSearchTrace(tree, val);
    startSandboxAnimation(steps, 'search');
  };

  const handleSandboxDelete = () => {
    const val = parseInt(inputValue);
    if (isNaN(val)) return toast.warning("Please enter a valid integer.");
    setInputValue('');
    const steps = bst.generateDeleteTrace(tree, val);
    startSandboxAnimation(steps, 'delete');
  };

  const handleSandboxBalance = () => {
    sounds.playSuccess();
    const balanced = bst.balanceBST(tree);
    setTree(balanced);
    setAnimMessage("Tree balanced successfully using AVL Inorder rebuilding.");
    toast.success("Tree balanced!");
  };

  const handleSandboxClear = () => {
    sounds.playTone(200, 'sine', 0.2);
    setTree(null);
    setAnimMessage("Tree cleared. Canvas is empty.");
  };

  const handleSandboxRandom = () => {
    sounds.playSuccess();
    // Generate a list of random unique numbers
    const set = new Set();
    while (set.size < 7) {
      set.add(Math.floor(Math.random() * 45) + 5);
    }
    const arr = Array.from(set);
    let newRoot = null;
    arr.forEach(val => {
      // Inline simple insert
      const insert = (node, v) => {
        if (!node) return { value: v, id: Math.random().toString(36).substring(2, 9), left: null, right: null };
        if (v < node.value) node.left = insert(node.left, v);
        else if (v > node.value) node.right = insert(node.right, v);
        return node;
      };
      newRoot = insert(newRoot, val);
    });
    setTree(newRoot);
    setAnimMessage("Generated a new random Binary Search Tree.");
  };

  // Traversals sandbox runner
  const handleSandboxTraversal = (type) => {
    if (!tree) return toast.warning("Tree is empty.");
    sounds.init();
    setIsAnimating(false);
    clearTimeout(timerRef.current);
    setActivePseudo('traverse');

    let order = [];
    if (type === 'Inorder') order = bst.getInorderOrder(tree);
    else if (type === 'Preorder') order = bst.getPreorderOrder(tree);
    else if (type === 'Postorder') order = bst.getPostorderOrder(tree);
    else if (type === 'BFS') order = bst.getBFSOrder(tree);

    // Build trace steps for traversal
    const steps = order.map((node, index) => {
      const visitedSlice = order.slice(0, index + 1).map(n => n.id);
      return {
        tree: bst.cloneTree(tree),
        highlightedNodeId: node.id,
        path: visitedSlice,
        message: `Visiting node ${node.value} (Step ${index + 1} of ${order.length} in ${type} Traversal).`,
        activeLine: 4
      };
    });

    // Add initial step
    steps.unshift({
      tree: bst.cloneTree(tree),
      highlightedNodeId: null,
      path: [],
      message: `Starting ${type} Traversal.`,
      activeLine: 0
    });

    startSandboxAnimation(steps, 'traverse');
  };

  // Playback Control Triggers
  const handlePlayPause = () => {
    if (traceSteps.length === 0) return;
    setIsAnimating(!isAnimating);
  };

  const handleStepForward = () => {
    if (traceSteps.length === 0 || currentStepIdx >= traceSteps.length - 1) return;
    setIsAnimating(false);
    const nextIdx = currentStepIdx + 1;
    setCurrentStepIdx(nextIdx);
    applyTraceStep(nextIdx);
    
    if (nextIdx === traceSteps.length - 1 && mode === 'sandbox') {
      const lastStep = traceSteps[nextIdx];
      if (!lastStep.errorNodeId) setTree(lastStep.tree);
    }
  };

  const handleStepBackward = () => {
    if (traceSteps.length === 0 || currentStepIdx <= 0) return;
    setIsAnimating(false);
    const prevIdx = currentStepIdx - 1;
    setCurrentStepIdx(prevIdx);
    applyTraceStep(prevIdx);
  };

  // Puzzle Campaign Logic Initializers
  const initLevel = useCallback((levelNum) => {
    sounds.init();
    setLevelCompleted(false);
    setGameOver(false);
    setLives(3);
    setPuzzleMessage('');

    if (levelNum === 1) {
      // Level 1: Construct tree. Start with root 25. Queue to insert: [15, 35, 10, 20, 40]
      setPuzzleTree({ value: 25, id: 'level1-root', left: null, right: null });
      const queue = [15, 35, 10, 20, 40];
      setLevel1Queue(queue);
      setLevel1CurrentVal(queue[0]);
      setPuzzleMessage("Level 1: Insert Challenge. Insert the current number into the correct BST slot!");
    } 
    else if (levelNum === 2) {
      // Level 2: Search path. Tree preloaded. Target node chosen.
      const baseTree = {
        value: 30, id: 'l2-root',
        left: {
          value: 15, id: 'l2-15',
          left: { value: 8, id: 'l2-8', left: null, right: null },
          right: { value: 22, id: 'l2-22', left: null, right: null }
        },
        right: {
          value: 50, id: 'l2-50',
          left: { value: 40, id: 'l2-40', left: null, right: null },
          right: { value: 65, id: 'l2-65', left: null, right: null }
        }
      };
      setPuzzleTree(baseTree);
      setLevel2Path([]);
      setPuzzleMessage("Level 2: Search Path. Trace the path to find target 22 by clicking nodes from the root down.");
    } 
    else if (levelNum === 3) {
      // Level 3: Traversal. Tree loaded. Target traversal sequence computed.
      const baseTree = {
        value: 28, id: 'l3-root',
        left: {
          value: 14, id: 'l3-14',
          left: { value: 7, id: 'l3-7', left: null, right: null },
          right: { value: 21, id: 'l3-21', left: null, right: null }
        },
        right: {
          value: 42, id: 'l3-42',
          left: null,
          right: { value: 56, id: 'l3-56', left: null, right: null }
        }
      };
      setPuzzleTree(baseTree);
      const sequence = bst.getInorderOrder(baseTree);
      setLevel3Sequence(sequence);
      setLevel3Clicks([]);
      setPuzzleMessage("Level 3: Traversal. Complete the IN-ORDER traversal of this tree by clicking nodes in order!");
    } 
    else if (levelNum === 4) {
      // Level 4: Delete Successor challenge.
      const baseTree = {
        value: 32, id: 'l4-root',
        left: {
          value: 16, id: 'l4-16', // target node to delete
          left: { value: 8, id: 'l4-8', left: null, right: null },
          right: {
            value: 24, id: 'l4-24',
            left: { value: 20, id: 'l4-20', left: null, right: null }, // this is the successor!
            right: { value: 28, id: 'l4-28', left: null, right: null }
          }
        },
        right: {
          value: 48, id: 'l4-48',
          left: null,
          right: null
        }
      };
      setPuzzleTree(baseTree);
      setLevel4TargetNode(16);
      setLevel4SuccessorNode('l4-20'); // In-order successor of 16 is min of right subtree (24) -> 20.
      setPuzzleMessage("Level 4: Deletion Successor. We want to delete node 16 (with 2 children). Click its In-order Successor.");
    } 
    else if (levelNum === 5) {
      // Level 5: AVL unbalanced tree. LL imbalance: 40 -> 30 -> 20
      const baseTree = {
        value: 40, id: 'l5-40',
        left: {
          value: 30, id: 'l5-30',
          left: { value: 20, id: 'l5-20', left: null, right: null },
          right: null
        },
        right: null
      };
      setPuzzleTree(baseTree);
      setLevel5PivotNode('l5-40'); // Node 40 is unbalanced (BF = +2)
      setPuzzleMessage("Level 5: Balance Challenge. Click the pivot node that is currently unbalanced.");
    }
  }, []);

  // Sync mode changes and initial level loaders
  useEffect(() => {
    if (mode === 'puzzles') {
      initLevel(currentLevel);
    } else {
      // Reset animations on return to sandbox
      setTraceSteps([]);
      setCurrentStepIdx(-1);
      setHighlightedNodeId(null);
      setSuccessNodeId(null);
      setErrorNodeId(null);
      setPathHighlighted([]);
      setAnimMessage("Welcome back! Select an operation below to animate.");
    }
  }, [mode, currentLevel, initLevel]);

  const handleIncorrectAction = (feedbackMsg) => {
    sounds.playError();
    setLives(prev => {
      const nextLives = prev - 1;
      if (nextLives <= 0) {
        setGameOver(true);
        sounds.playLose();
        toast.error("Game Over! Try again.");
      } else {
        toast.error(feedbackMsg || "Incorrect action!");
      }
      return nextLives;
    });
  };

  // Node Clicking Handlers in Puzzles
  const handlePuzzleNodeClick = (node) => {
    if (levelCompleted || gameOver) return;
    
    // Level 2 Handler: Search Path
    if (currentLevel === 2) {
      const expectedPath = ['l2-root', 'l2-15', 'l2-22']; // path to 22
      const stepIdx = level2Path.length;
      
      if (node.id === expectedPath[stepIdx]) {
        sounds.playClick();
        const newPath = [...level2Path, node.id];
        setLevel2Path(newPath);
        
        if (newPath.length === expectedPath.length) {
          sounds.playSuccess();
          setLevelCompleted(true);
          setScore(prev => prev + 100);
          toast.success("Correct! Search Path fully identified.");
        } else {
          setPuzzleMessage(`Correct path step! Next, branch ${stepIdx === 0 ? "left" : "right"}...`);
        }
      } else {
        handleIncorrectAction("Incorrect path node! A binary search compares values to go left or right.");
      }
    }
    
    // Level 3 Handler: Traversal sequence clicks
    else if (currentLevel === 3) {
      const stepIdx = level3Clicks.length;
      const expectedNode = level3Sequence[stepIdx];
      
      if (node.id === expectedNode.id) {
        sounds.playClick();
        const newClicks = [...level3Clicks, node.id];
        setLevel3Clicks(newClicks);
        
        if (newClicks.length === level3Sequence.length) {
          sounds.playSuccess();
          setLevelCompleted(true);
          setScore(prev => prev + 150);
          toast.success("Success! Inorder traversal completed!");
        } else {
          setPuzzleMessage(`Visited ${node.value}. ${level3Sequence.length - newClicks.length} nodes remaining.`);
        }
      } else {
        handleIncorrectAction(`Wrong node! Remember, Inorder traversal visits Left subtree, then Root, then Right subtree.`);
      }
    }
    
    // Level 4 Handler: Delete successor click
    else if (currentLevel === 4) {
      if (node.id === level4SuccessorNode) {
        sounds.playSuccess();
        setLevelCompleted(true);
        setScore(prev => prev + 200);
        
        // Visual effect: substitute node values
        const copyTree = bst.cloneTree(puzzleTree);
        // Find 16 and replace with 20, then delete original 20
        copyTree.left.value = 20;
        copyTree.left.right.left = null;
        setPuzzleTree(copyTree);
        
        toast.success("Correct! 20 is the smallest node in the right subtree of 16.");
      } else {
        handleIncorrectAction("Incorrect node! The successor is the smallest value in the deleted node's right subtree.");
      }
    }
    
    // Level 5 Handler: AVL unbalanced pivot click
    else if (currentLevel === 5) {
      if (node.id === level5PivotNode) {
        sounds.playSuccess();
        // Show selection popup overlay
        setPuzzleMessage("Pivot node selected! Choose the correct rotation option below.");
      } else {
        handleIncorrectAction("Incorrect! Only the root node 40 is unbalanced (left height 2, right height 0).");
      }
    }
  };

  // Click handler for Slots in Level 1 (Insert Challenge)
  const handleSlotClick = (slot) => {
    if (currentLevel !== 1 || levelCompleted || gameOver) return;

    // Verify if slot clicked is the correct slot
    const trace = bst.generateInsertTrace(puzzleTree, level1CurrentVal);
    const lastStep = trace[trace.length - 1];
    
    // The final step outputs the updated tree
    const checkTree = lastStep.tree;
    
    if (slot.isCorrect) {
      sounds.playSuccess();
      setPuzzleTree(checkTree);
      
      const newQueue = level1Queue.slice(1);
      setLevel1Queue(newQueue);
      
      if (newQueue.length === 0) {
        setLevelCompleted(true);
        setScore(prev => prev + 100);
        toast.success("Level 1 Complete! Excellent BST construction.");
      } else {
        setLevel1CurrentVal(newQueue[0]);
        setPuzzleMessage(`Correct placement! Next number to place: ${newQueue[0]}`);
      }
    } else {
      handleIncorrectAction(`Wrong slot! Compare ${level1CurrentVal} with node values starting from the root to trace its path.`);
    }
  };

  // Level 5 Rotation Trigger
  const handleRotationSelect = (type) => {
    if (currentLevel !== 5 || levelCompleted) return;
    
    if (type === 'right') {
      sounds.playWin();
      // Apply right rotate on root (40)
      const rotated = bst.cloneTree(puzzleTree);
      const newRoot = rotated.left;
      rotated.left = newRoot.right;
      newRoot.right = rotated;
      setPuzzleTree(newRoot);
      setLevelCompleted(true);
      setScore(prev => prev + 250);
      toast.success("Awesome! Right rotation balanced the AVL tree perfectly.");
    } else {
      handleIncorrectAction("Incorrect rotation! An LL imbalance requires a Single Right Rotation to balance.");
    }
  };

  // Layout calculation helper depending on mode
  const getRenderCoordinates = () => {
    const activeTree = mode === 'sandbox' ? 
      (traceSteps.length > 0 && currentStepIdx >= 0 ? traceSteps[currentStepIdx].tree : tree) :
      puzzleTree;
      
    if (!activeTree) return { nodes: [], edges: [], slots: [] };
    
    const nodes = bst.layoutTree(activeTree, 400, 60, 160, 80);
    const edges = bst.getEdges(activeTree, 400, 60, 160, 80);
    
    // Generate placement slots if Level 1 is active
    let slots = [];
    if (mode === 'puzzles' && currentLevel === 1 && level1CurrentVal !== null) {
      // Find where level1CurrentVal should go
      const trace = bst.generateInsertTrace(activeTree, level1CurrentVal);
      const lastStep = trace[trace.length - 1];
      const correctParentId = lastStep.path[lastStep.path.length - 2];
      
      // Calculate all open slots
      const calculateAllSlots = (node, x, y, widthOffset, levelHeight) => {
        if (!node) return [];
        const res = [];
        if (!node.left) {
          const sx = x - widthOffset;
          const sy = y + levelHeight;
          const isCorrect = node.id === correctParentId && level1CurrentVal < node.value;
          res.push({ id: `slot-l-${node.id}`, parentId: node.id, direction: 'left', x: sx, y: sy, isCorrect });
        } else {
          res.push(...calculateAllSlots(node.left, x - widthOffset, y + levelHeight, widthOffset / 2, levelHeight));
        }
        
        if (!node.right) {
          const sx = x + widthOffset;
          const sy = y + levelHeight;
          const isCorrect = node.id === correctParentId && level1CurrentVal > node.value;
          res.push({ id: `slot-r-${node.id}`, parentId: node.id, direction: 'right', x: sx, y: sy, isCorrect });
        } else {
          res.push(...calculateAllSlots(node.right, x + widthOffset, y + levelHeight, widthOffset / 2, levelHeight));
        }
        return res;
      };
      
      slots = calculateAllSlots(activeTree, 400, 60, 160, 80);
    }
    
    return { nodes, edges, slots };
  };

  const { nodes, edges, slots } = getRenderCoordinates();

  // Export / Import state
  const handleExport = () => {
    if (!tree) return toast.warning("Nothing to export.");
    navigator.clipboard.writeText(JSON.stringify(tree));
    toast.success("Tree exported JSON copied to clipboard!");
  };

  const handleImport = () => {
    sounds.playClick();
    const str = prompt("Paste your BST JSON string here:");
    if (!str) return;
    try {
      const parsed = JSON.parse(str);
      // Simple validator
      if (parsed && typeof parsed.value === 'number') {
        setTree(parsed);
        setTraceSteps([]);
        setCurrentStepIdx(-1);
        setAnimMessage("Tree imported successfully.");
        toast.success("Tree imported!");
      } else {
        throw new Error("Invalid structure");
      }
    } catch (err) {
      console.warn("Import parse failure:", err);
      toast.error("Failed to parse JSON. Please verify it's a correct BST JSON format.");
    }
  };

  return (
    <div className="app-container">
      {/* Header bar */}
      <header className="header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="animate-pulse-glow" style={{ width: '1.25rem', height: '1.25rem', borderRadius: '50%', backgroundColor: 'var(--primary)' }}></div>
          <h1 style={{ fontSize: '1.25rem', margin: 0, letterSpacing: '0.05em', color: 'var(--text-primary)', fontWeight: 700 }}>
            BST GENE <span style={{ color: 'var(--secondary)', fontSize: '0.75rem', verticalAlign: 'super' }}>V1.0</span>
          </h1>
        </div>
        
        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className={`btn-cyber ${mode === 'sandbox' ? '' : 'btn-cyber-secondary'}`}
            onClick={() => { setMode('sandbox'); handleSoundClick(); }}
          >
            <BookOpen size={16} /> Sandbox
          </button>
          <button 
            className={`btn-cyber ${mode === 'puzzles' ? '' : 'btn-cyber-secondary'}`}
            onClick={() => { setMode('puzzles'); handleSoundClick(); }}
          >
            <Gamepad2 size={16} /> Puzzles
          </button>
        </div>

        {/* Theme and Volume Utility */}
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button className="btn-cyber btn-cyber-secondary btn-icon-only" onClick={() => { setTheme(theme === 'dark' ? 'light' : 'dark'); handleSoundClick(); }}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {/* Sidebar Panel */}
      <aside className="sidebar-panel">
        
        {mode === 'sandbox' ? (
          <>
            {/* Sandbox Operations */}
            <div className="glass-panel" style={{ padding: '1rem' }}>
              <h2 style={{ fontSize: '0.9rem', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sliders size={16} color="var(--primary)" /> Operations
              </h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input 
                    type="number" 
                    placeholder="Val" 
                    className="input-cyber" 
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    style={{ flex: 1 }}
                    onKeyDown={(e) => e.key === 'Enter' && handleSandboxInsert()}
                  />
                  <button className="btn-cyber btn-icon-only" onClick={handleSandboxInsert} title="Insert node">
                    <Plus size={16} />
                  </button>
                  <button className="btn-cyber btn-cyber-secondary btn-icon-only" onClick={handleSandboxSearch} title="Search node">
                    <Search size={16} />
                  </button>
                  <button className="btn-cyber btn-cyber-accent btn-icon-only" onClick={handleSandboxDelete} title="Delete node">
                    <Trash size={16} />
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button className="btn-cyber btn-cyber-secondary" style={{ fontSize: '0.7rem' }} onClick={handleSandboxBalance}>
                    <RefreshCw size={12} /> Auto Balance
                  </button>
                  <button className="btn-cyber btn-cyber-accent" style={{ fontSize: '0.7rem' }} onClick={handleSandboxClear}>
                    <Trash size={12} /> Clear Tree
                  </button>
                </div>
                
                <button className="btn-cyber" style={{ width: '100%', fontSize: '0.75rem' }} onClick={handleSandboxRandom}>
                  <Shuffle size={14} /> Generate Random
                </button>
              </div>
            </div>

            {/* Sandbox Traversals */}
            <div className="glass-panel" style={{ padding: '1rem' }}>
              <h2 style={{ fontSize: '0.9rem', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <RefreshCw size={16} color="var(--secondary)" /> Traversals
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <button className="btn-cyber btn-cyber-secondary" style={{ fontSize: '0.7rem' }} onClick={() => handleSandboxTraversal('Inorder')}>In-Order</button>
                <button className="btn-cyber btn-cyber-secondary" style={{ fontSize: '0.7rem' }} onClick={() => handleSandboxTraversal('Preorder')}>Pre-Order</button>
                <button className="btn-cyber btn-cyber-secondary" style={{ fontSize: '0.7rem' }} onClick={() => handleSandboxTraversal('Postorder')}>Post-Order</button>
                <button className="btn-cyber btn-cyber-secondary" style={{ fontSize: '0.7rem' }} onClick={() => handleSandboxTraversal('BFS')}>BFS (Level)</button>
              </div>
            </div>

            {/* Real-time Statistics */}
            <div className="glass-panel" style={{ padding: '1rem' }}>
              <h3 style={{ fontSize: '0.85rem', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)' }}>Tree Stats</h3>
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-value">{bst.getHeight(tree)}</div>
                  <div className="stat-label">Height</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{bst.getSize(tree)}</div>
                  <div className="stat-label">Nodes</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value" style={{ color: bst.isBalanced(tree) ? 'var(--secondary)' : 'var(--accent)' }}>
                    {bst.isBalanced(tree) ? "YES" : "NO"}
                  </div>
                  <div className="stat-label">Balanced</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{tree ? bst.getMinNode(tree).value : "-"}</div>
                  <div className="stat-label">Min Val</div>
                </div>
              </div>
            </div>

            {/* Algorithm Code View */}
            <div className="glass-panel" style={{ padding: '1rem', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ fontSize: '0.85rem', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)' }}>
                Trace Code: {activePseudo.toUpperCase()}
              </h3>
              <div className="code-panel" style={{ flexGrow: 1 }}>
                {PSEUDO_CODES[activePseudo].map((line, idx) => (
                  <div 
                    key={idx} 
                    className={`code-line ${activeLine === idx ? 'code-line-active' : ''}`}
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>

            {/* Import / Export File Utilities */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <button className="btn-cyber btn-cyber-secondary" style={{ fontSize: '0.7rem' }} onClick={handleExport}>
                <Download size={12} /> Export JSON
              </button>
              <button className="btn-cyber btn-cyber-secondary" style={{ fontSize: '0.7rem' }} onClick={handleImport}>
                <Upload size={12} /> Import JSON
              </button>
            </div>
          </>
        ) : (
          /* Puzzle Game Sidebar */
          <>
            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>Level Progress</span>
                <span style={{ fontSize: '1rem', fontWeight: 'bold', color: 'var(--secondary)' }}>{currentLevel} / 5</span>
              </div>
              
              {/* Level Selector grid */}
              <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '1rem' }}>
                {[1, 2, 3, 4, 5].map(lvl => (
                  <button 
                    key={lvl}
                    className={`btn-cyber ${currentLevel === lvl ? '' : 'btn-cyber-secondary'}`}
                    style={{ flex: 1, padding: '0.5rem 0' }}
                    onClick={() => { setCurrentLevel(lvl); initLevel(lvl); }}
                  >
                    L{lvl}
                  </button>
                ))}
              </div>

              {/* Score HUD */}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Score</span>
                <span style={{ fontWeight: 'bold', color: 'var(--secondary)' }}>{score} pts</span>
              </div>
            </div>

            {/* Game Objective details */}
            <div className="glass-panel" style={{ padding: '1.25rem', flexGrow: 1 }}>
              <h3 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Trophy size={16} color="var(--primary)" /> Level {currentLevel} Objective
              </h3>
              
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: '1.4' }}>
                {currentLevel === 1 && "Insert the scrolling numbers into their mathematically correct BST slots. Remember: numbers smaller than a node go left, larger numbers go right."}
                {currentLevel === 2 && "Identify the binary search path to find node 22. Click the nodes in order from the root down to the target."}
                {currentLevel === 3 && "Perform an Inorder Traversal of the tree. Click the nodes in the exact left-root-right visiting sequence."}
                {currentLevel === 4 && "Locate the replacement node for deletion of node 16. In standard BSTs, a node with 2 children is replaced by its In-order Successor."}
                {currentLevel === 5 && "AVL imbalance has occurred at node 40 (left subtree height 2, right subtree height 0). Click node 40 first, then select the right rotation."}
              </p>

              {/* Extra level specific UI indicators */}
              {currentLevel === 1 && level1CurrentVal !== null && (
                <div style={{ background: 'rgba(139, 92, 246, 0.1)', border: '1px solid var(--primary)', borderRadius: '0.5rem', padding: '0.75rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Next to Insert</div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--primary)' }}>{level1CurrentVal}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Remaining: {level1Queue.join(', ')}</div>
                </div>
              )}

              {currentLevel === 5 && puzzleTree && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
                  <button className="btn-cyber btn-cyber-secondary" style={{ fontSize: '0.75rem' }} onClick={() => handleRotationSelect('left')}>Rotate Left</button>
                  <button className="btn-cyber" style={{ fontSize: '0.75rem' }} onClick={() => handleRotationSelect('right')}>Rotate Right</button>
                  <button className="btn-cyber btn-cyber-secondary" style={{ fontSize: '0.75rem' }} onClick={() => handleRotationSelect('left-right')}>Left-Right Rotate</button>
                  <button className="btn-cyber btn-cyber-secondary" style={{ fontSize: '0.75rem' }} onClick={() => handleRotationSelect('right-left')}>Right-Left Rotate</button>
                </div>
              )}
            </div>

            <button className="btn-cyber btn-cyber-accent" style={{ width: '100%' }} onClick={() => initLevel(currentLevel)}>
              <RotateCcw size={16} /> Reset Level
            </button>
          </>
        )}
      </aside>

      {/* Visual Canvas Panel */}
      <main className="main-content">
        
        {/* Game Mode HUD (Lives / Messages) */}
        {mode === 'puzzles' ? (
          <div className="game-hud glass-panel">
            <div className="lives-container">
              {[1, 2, 3].map(h => (
                <Heart 
                  key={h} 
                  className={`heart-icon ${lives < h ? 'heart-lost' : ''}`} 
                  fill={lives >= h ? 'var(--accent)' : 'none'}
                />
              ))}
            </div>
            <div style={{ borderLeft: '1px solid rgba(255,255,255,0.1)', height: '1.5rem' }}></div>
            <span style={{ fontSize: '0.85rem', fontWeight: '500', color: 'var(--text-primary)' }}>
              {puzzleMessage || "Complete the level objectives!"}
            </span>
          </div>
        ) : (
          // Sandbox Animation playback UI
          traceSteps.length > 0 && (
            <div className="game-hud glass-panel" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <button className="btn-cyber btn-cyber-secondary btn-icon-only" onClick={handleStepBackward} disabled={currentStepIdx <= 0} title="Previous Step">
                <SkipBack size={14} />
              </button>
              <button className="btn-cyber btn-icon-only" onClick={handlePlayPause} title={isAnimating ? "Pause" : "Play"}>
                {isAnimating ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <button className="btn-cyber btn-cyber-secondary btn-icon-only" onClick={handleStepForward} disabled={currentStepIdx >= traceSteps.length - 1} title="Next Step">
                <SkipForward size={14} />
              </button>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Step {currentStepIdx + 1} / {traceSteps.length}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Speed</span>
                <input 
                  type="range" 
                  min="200" 
                  max="2000" 
                  step="200"
                  value={animationSpeed} 
                  onChange={(e) => setAnimationSpeed(parseInt(e.target.value))}
                  style={{ width: '80px', accentColor: 'var(--primary)' }}
                />
              </div>
            </div>
          )
        )}

        {/* The SVG Canvas Container */}
        <div 
          className="canvas-container"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          ref={canvasRef}
        >
          <svg className="canvas-svg">
            {/* Main view container group mapping pan/zoom transforms */}
            <g transform={`translate(${200 + pan.x}, ${80 + pan.y}) scale(${zoom})`}>
              
              {/* Draw Edges */}
              {edges.map(edge => {
                const isEdgeHighlighted = mode === 'sandbox' && 
                  pathHighlighted.includes(edge.id.split('-')[0]) && 
                  pathHighlighted.includes(edge.id.split('-')[1]);
                
                return (
                  <path
                    key={edge.id}
                    className={`tree-edge-line ${isEdgeHighlighted ? 'edge-highlighted' : 'edge-normal'}`}
                    d={`M ${edge.from.x} ${edge.from.y} C ${edge.from.x} ${(edge.from.y + edge.to.y)/2}, ${edge.to.x} ${(edge.from.y + edge.to.y)/2}, ${edge.to.x} ${edge.to.y}`}
                    fill="none"
                  />
                );
              })}

              {/* Draw Insertion slots in Level 1 */}
              {slots.map(slot => (
                <g key={slot.id} onClick={() => handleSlotClick(slot)}>
                  <circle
                    className="slot-circle animate-pulse-glow"
                    cx={slot.x}
                    cy={slot.y}
                    r={20}
                  />
                  <text
                    x={slot.x}
                    y={slot.y + 4}
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    fontSize="11"
                    fontWeight="bold"
                    style={{ pointerEvents: 'none' }}
                  >
                    +
                  </text>
                </g>
              ))}

              {/* Draw Nodes */}
              {nodes.map(node => {
                // Determine CSS state class of the node
                let stateClass = 'node-state-normal';
                
                if (mode === 'sandbox') {
                  if (node.id === successNodeId) stateClass = 'node-state-success';
                  else if (node.id === errorNodeId) stateClass = 'node-state-error';
                  else if (node.id === highlightedNodeId) stateClass = 'node-state-active';
                  else if (pathHighlighted.includes(node.id)) stateClass = 'node-state-highlight';
                } else {
                  // Puzzle Mode highlighters
                  if (currentLevel === 2) {
                    if (level2Path.includes(node.id)) stateClass = 'node-state-success';
                  } 
                  else if (currentLevel === 3) {
                    if (level3Clicks.includes(node.id)) stateClass = 'node-state-success';
                  }
                  else if (currentLevel === 4) {
                    if (node.value === level4TargetNode) stateClass = 'node-state-error';
                  }
                }

                return (
                  <g 
                    key={node.id} 
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => mode === 'puzzles' ? handlePuzzleNodeClick(node) : null}
                    className="animate-node-appear"
                  >
                    {/* Glowing outer shadow ring */}
                    <circle
                      r={24}
                      className={stateClass}
                      style={{ transition: 'all 0.3s ease' }}
                    />
                    {/* Node value label */}
                    <text
                      textAnchor="middle"
                      dy={5}
                      fill="var(--node-text)"
                      fontSize="13px"
                      fontWeight="600"
                      style={{ userSelect: 'none', pointerEvents: 'none' }}
                    >
                      {node.value}
                    </text>
                  </g>
                );
              })}

            </g>
          </svg>

          {/* Toast / Sandbox trace message indicator */}
          <div style={{ position: 'absolute', bottom: '1rem', left: '1rem', right: '1rem', display: 'flex', justifyContent: 'space-between', pointerEvents: 'none' }}>
            <div className="glass-panel" style={{ padding: '0.75rem 1.25rem', pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: '0.5rem', maxWidth: '60%', background: 'rgba(15,23,42,0.85)' }}>
              <Info size={16} color="var(--primary)" />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                {mode === 'sandbox' ? animMessage : puzzleMessage}
              </span>
            </div>

            {/* Zoom Controls HUD */}
            <div className="glass-panel" style={{ padding: '0.5rem', display: 'flex', gap: '0.25rem', pointerEvents: 'auto' }}>
              <button className="btn-cyber btn-cyber-secondary btn-icon-only" style={{ height: '1.75rem', width: '1.75rem' }} onClick={() => handleZoom(1)} title="Zoom In">+</button>
              <button className="btn-cyber btn-cyber-secondary btn-icon-only" style={{ height: '1.75rem', width: '1.75rem' }} onClick={() => handleZoom(-1)} title="Zoom Out">-</button>
              <button className="btn-cyber btn-cyber-secondary btn-icon-only" style={{ height: '1.75rem', width: '1.75rem' }} onClick={resetPan} title="Reset view">
                <RefreshCw size={10} />
              </button>
            </div>
          </div>
        </div>

        {/* Puzzle Completion Success Overlay modal */}
        <div className={`overlay-container ${levelCompleted ? 'show' : ''}`}>
          <div className="overlay-card glass-panel" style={{ borderColor: 'var(--secondary)' }}>
            <Trophy size={48} color="var(--secondary)" style={{ margin: '0 auto 1rem', filter: 'drop-shadow(0 0 10px var(--secondary-glow))' }} />
            <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Level Completed!</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              Excellent job. You have completed the objective for Level {currentLevel}.
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
              {currentLevel < 5 ? (
                <button 
                  className="btn-cyber"
                  onClick={() => {
                    sounds.playClick();
                    setCurrentLevel(prev => prev + 1);
                  }}
                >
                  Next Level <ChevronRight size={16} />
                </button>
              ) : (
                <button 
                  className="btn-cyber" 
                  onClick={() => {
                    sounds.playWin();
                    toast.success("Congratulations! You completed the Campaign!");
                    setCurrentLevel(1);
                  }}
                >
                  Restart Campaign
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Puzzle Failure Game Over Overlay modal */}
        <div className={`overlay-container ${gameOver ? 'show' : ''}`}>
          <div className="overlay-card glass-panel" style={{ borderColor: 'var(--accent)' }}>
            <AlertCircle size={48} color="var(--accent)" style={{ margin: '0 auto 1rem', filter: 'drop-shadow(0 0 10px var(--accent-glow))' }} />
            <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Game Over</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              You ran out of lives. Review Binary Search Tree properties and try again!
            </p>
            <button 
              className="btn-cyber btn-cyber-accent"
              onClick={() => initLevel(currentLevel)}
            >
              Retry Level
            </button>
          </div>
        </div>

      </main>
      
      <ToastContainer position="top-right" theme={theme} />
    </div>
  );
}

export default App;
