// BST Utility Helpers for Binary Search Tree Game & Visualizer

// Clone a tree recursively
export const cloneTree = (node) => {
  if (!node) return null;
  return {
    id: node.id,
    value: node.value,
    left: cloneTree(node.left),
    right: cloneTree(node.right),
  };
};

// Get height of the tree (root height = 0 for single node, or -1 for empty)
export const getHeight = (node) => {
  if (!node) return -1;
  return 1 + Math.max(getHeight(node.left), getHeight(node.right));
};

// Get total count of nodes
export const getSize = (node) => {
  if (!node) return 0;
  return 1 + getSize(node.left) + getSize(node.right);
};

// Check if tree is height-balanced (AVL)
export const isBalanced = (node) => {
  if (!node) return true;
  const leftH = getHeight(node.left);
  const rightH = getHeight(node.right);
  if (Math.abs(leftH - rightH) > 1) return false;
  return isBalanced(node.left) && isBalanced(node.right);
};

// Check if tree is Full (each node has 0 or 2 children)
export const isFull = (node) => {
  if (!node) return true;
  if ((node.left && !node.right) || (!node.left && node.right)) return false;
  return isFull(node.left) && isFull(node.right);
};

// Check if tree is Complete
export const isComplete = (root) => {
  if (!root) return true;
  const queue = [root];
  let flag = false;
  while (queue.length > 0) {
    const current = queue.shift();
    if (current.left) {
      if (flag) return false;
      queue.push(current.left);
    } else {
      flag = true;
    }

    if (current.right) {
      if (flag) return false;
      queue.push(current.right);
    } else {
      flag = true;
    }
  }
  return true;
};

// Get min value in tree
export const getMinNode = (node) => {
  if (!node) return null;
  let current = node;
  while (current.left) {
    current = current.left;
  }
  return current;
};

// Get max value in tree
export const getMaxNode = (node) => {
  if (!node) return null;
  let current = node;
  while (current.right) {
    current = current.right;
  }
  return current;
};

// Generate list of all nodes flatly
export const collectNodes = (node) => {
  if (!node) return [];
  return [node, ...collectNodes(node.left), ...collectNodes(node.right)];
};

// Standard Traversals returning ordered list of node items
export const getInorderOrder = (node) => {
  if (!node) return [];
  return [...getInorderOrder(node.left), node, ...getInorderOrder(node.right)];
};

export const getPreorderOrder = (node) => {
  if (!node) return [];
  return [node, ...getPreorderOrder(node.left), ...getPreorderOrder(node.right)];
};

export const getPostorderOrder = (node) => {
  if (!node) return [];
  return [...getPostorderOrder(node.left), ...getPostorderOrder(node.right), node];
};

export const getBFSOrder = (root) => {
  if (!root) return [];
  const result = [];
  const queue = [root];
  while (queue.length > 0) {
    const current = queue.shift();
    result.push(current);
    if (current.left) queue.push(current.left);
    if (current.right) queue.push(current.right);
  }
  return result;
};

// Calculate SVG node layout coordinates recursively
export const layoutTree = (node, x, y, widthOffset, levelHeight, depth = 0) => {
  if (!node) return [];
  const current = {
    id: node.id,
    value: node.value,
    x,
    y,
    depth,
    hasLeft: !!node.left,
    hasRight: !!node.right,
  };
  const leftNodes = layoutTree(node.left, x - widthOffset, y + levelHeight, widthOffset / 2, levelHeight, depth + 1);
  const rightNodes = layoutTree(node.right, x + widthOffset, y + levelHeight, widthOffset / 2, levelHeight, depth + 1);
  
  return [current, ...leftNodes, ...rightNodes];
};

// Calculate SVG edges
export const getEdges = (node, x, y, widthOffset, levelHeight) => {
  if (!node) return [];
  const edges = [];
  if (node.left) {
    const childX = x - widthOffset;
    const childY = y + levelHeight;
    edges.push({
      id: `${node.id}-${node.left.id}`,
      from: { x, y },
      to: { x: childX, y: childY },
    });
    edges.push(...getEdges(node.left, childX, childY, widthOffset / 2, levelHeight));
  }
  if (node.right) {
    const childX = x + widthOffset;
    const childY = y + levelHeight;
    edges.push({
      id: `${node.id}-${node.right.id}`,
      from: { x, y },
      to: { x: childX, y: childY },
    });
    edges.push(...getEdges(node.right, childX, childY, widthOffset / 2, levelHeight));
  }
  return edges;
};

// Generate Search Trace Steps
export const generateSearchTrace = (root, target) => {
  const steps = [];
  const path = [];
  let node = root;
  
  steps.push({
    tree: cloneTree(root),
    highlightedNodeId: null,
    path: [],
    message: `Beginning binary search for target value ${target}.`,
    activeLine: 0
  });

  while (node) {
    path.push(node.id);
    steps.push({
      tree: cloneTree(root),
      highlightedNodeId: node.id,
      path: [...path],
      message: `Comparing target ${target} with current node ${node.value}.`,
      activeLine: 1
    });

    if (target === node.value) {
      steps.push({
        tree: cloneTree(root),
        highlightedNodeId: node.id,
        successNodeId: node.id,
        path: [...path],
        message: `Match found! Node ${node.value} equals target ${target}.`,
        activeLine: 2
      });
      return steps;
    }

    if (target < node.value) {
      steps.push({
        tree: cloneTree(root),
        highlightedNodeId: node.id,
        path: [...path],
        message: `${target} < ${node.value}. Branching LEFT.`,
        activeLine: 3
      });
      node = node.left;
    } else {
      steps.push({
        tree: cloneTree(root),
        highlightedNodeId: node.id,
        path: [...path],
        message: `${target} > ${node.value}. Branching RIGHT.`,
        activeLine: 4
      });
      node = node.right;
    }
  }

  steps.push({
    tree: cloneTree(root),
    highlightedNodeId: null,
    errorNodeId: path[path.length - 1] || null,
    path: [...path],
    message: `Target ${target} not found in the Binary Search Tree.`,
    activeLine: 5
  });

  return steps;
};

// Generate Insert Trace Steps
export const generateInsertTrace = (root, value) => {
  const steps = [];
  const path = [];
  const newId = Math.random().toString(36).substring(2, 9);
  const newNode = { value, id: newId, left: null, right: null };

  if (!root) {
    steps.push({
      tree: newNode,
      highlightedNodeId: newId,
      successNodeId: newId,
      path: [newId],
      message: `Tree is empty. Inserting ${value} as the root node.`,
      activeLine: 0
    });
    return steps;
  }

  const currentTree = cloneTree(root);
  let node = currentTree;

  steps.push({
    tree: cloneTree(currentTree),
    highlightedNodeId: null,
    path: [],
    message: `Locating insertion spot for value ${value}.`,
    activeLine: 0
  });

  while (node) {
    path.push(node.id);
    steps.push({
      tree: cloneTree(currentTree),
      highlightedNodeId: node.id,
      path: [...path],
      message: `Comparing new value ${value} with current node ${node.value}.`,
      activeLine: 1
    });

    if (value === node.value) {
      steps.push({
        tree: cloneTree(currentTree),
        highlightedNodeId: node.id,
        errorNodeId: node.id,
        path: [...path],
        message: `Value ${value} already exists! Duplicates are not allowed in a standard BST.`,
        activeLine: 2
      });
      return steps;
    }

    if (value < node.value) {
      steps.push({
        tree: cloneTree(currentTree),
        highlightedNodeId: node.id,
        path: [...path],
        message: `${value} < ${node.value}. Moving LEFT.`,
        activeLine: 3
      });
      if (!node.left) {
        node.left = { value, id: newId, left: null, right: null };
        path.push(newId);
        steps.push({
          tree: cloneTree(currentTree),
          highlightedNodeId: newId,
          successNodeId: newId,
          path: [...path],
          message: `Left child is empty. Inserting ${value} here.`,
          activeLine: 4
        });
        break;
      }
      node = node.left;
    } else {
      steps.push({
        tree: cloneTree(currentTree),
        highlightedNodeId: node.id,
        path: [...path],
        message: `${value} > ${node.value}. Moving RIGHT.`,
        activeLine: 5
      });
      if (!node.right) {
        node.right = { value, id: newId, left: null, right: null };
        path.push(newId);
        steps.push({
          tree: cloneTree(currentTree),
          highlightedNodeId: newId,
          successNodeId: newId,
          path: [...path],
          message: `Right child is empty. Inserting ${value} here.`,
          activeLine: 6
        });
        break;
      }
      node = node.right;
    }
  }

  return steps;
};

// Generate Delete Trace Steps
export const generateDeleteTrace = (root, value) => {
  const steps = [];
  const path = [];
  
  if (!root) {
    steps.push({
      tree: null,
      highlightedNodeId: null,
      path: [],
      message: `Tree is empty. Cannot delete value.`,
      activeLine: 0
    });
    return steps;
  }

  const currentTree = cloneTree(root);
  let parent = null;
  let node = currentTree;
  let found = false;

  steps.push({
    tree: cloneTree(currentTree),
    highlightedNodeId: null,
    path: [],
    message: `Searching for node ${value} to delete.`,
    activeLine: 0
  });

  while (node) {
    path.push(node.id);
    steps.push({
      tree: cloneTree(currentTree),
      highlightedNodeId: node.id,
      path: [...path],
      message: `Comparing deletion target ${value} with current node ${node.value}.`,
      activeLine: 1
    });

    if (value === node.value) {
      found = true;
      break;
    }

    parent = node;
    if (value < node.value) {
      steps.push({
        tree: cloneTree(currentTree),
        highlightedNodeId: node.id,
        path: [...path],
        message: `${value} < ${node.value}. Searching LEFT subtree.`,
        activeLine: 2
      });
      node = node.left;
    } else {
      steps.push({
        tree: cloneTree(currentTree),
        highlightedNodeId: node.id,
        path: [...path],
        message: `${value} > ${node.value}. Searching RIGHT subtree.`,
        activeLine: 3
      });
      node = node.right;
    }
  }

  if (!found) {
    steps.push({
      tree: cloneTree(currentTree),
      highlightedNodeId: null,
      errorNodeId: path[path.length - 1] || null,
      path: [...path],
      message: `Target value ${value} was not found. Deletion aborted.`,
      activeLine: 4
    });
    return steps;
  }

  // Node is found!
  steps.push({
    tree: cloneTree(currentTree),
    highlightedNodeId: node.id,
    path: [...path],
    message: `Found node ${node.value}! Analysing children configuration.`,
    activeLine: 5
  });

  // Case 1: Leaf node
  if (!node.left && !node.right) {
    if (!parent) {
      steps.push({
        tree: null,
        highlightedNodeId: null,
        path: [],
        message: `Node is the root and has no children. Removing root.`,
        activeLine: 6
      });
    } else {
      if (parent.left === node) parent.left = null;
      else parent.right = null;
      steps.push({
        tree: cloneTree(currentTree),
        highlightedNodeId: null,
        path: [],
        message: `Node is a leaf. Removing it from parent node ${parent.value}.`,
        activeLine: 6
      });
    }
  }
  // Case 2: One child
  else if (!node.left || !node.right) {
    const child = node.left || node.right;
    if (!parent) {
      steps.push({
        tree: cloneTree(child),
        highlightedNodeId: child.id,
        path: [child.id],
        message: `Node is root with one child. Replacing root with child ${child.value}.`,
        activeLine: 7
      });
    } else {
      if (parent.left === node) parent.left = child;
      else parent.right = child;
      steps.push({
        tree: cloneTree(currentTree),
        highlightedNodeId: child.id,
        path: [],
        message: `Node has one child. Replacing node with its child ${child.value}.`,
        activeLine: 7
      });
    }
  }
  // Case 3: Two children
  else {
    steps.push({
      tree: cloneTree(currentTree),
      highlightedNodeId: node.id,
      path: [...path],
      message: `Node has two children. Finding the In-order Successor (min node in right subtree).`,
      activeLine: 8
    });

    let succParent = node;
    let succ = node.right;
    const succPath = [...path, succ.id];

    steps.push({
      tree: cloneTree(currentTree),
      highlightedNodeId: succ.id,
      path: [...succPath],
      message: `Go right once to ${succ.value}.`,
      activeLine: 9
    });

    while (succ.left) {
      succParent = succ;
      succ = succ.left;
      succPath.push(succ.id);
      steps.push({
        tree: cloneTree(currentTree),
        highlightedNodeId: succ.id,
        path: [...succPath],
        message: `Follow left branch to find minimum: ${succ.value}.`,
        activeLine: 10
      });
    }

    // Successor value is selected
    const succValue = succ.value;
    node.value = succValue;
    
    steps.push({
      tree: cloneTree(currentTree),
      highlightedNodeId: node.id,
      path: [...path],
      message: `Replacing node value with successor value ${succValue}.`,
      activeLine: 11
    });

    // Delete the successor node (has at most one child)
    if (succParent.left === succ) {
      succParent.left = succ.right;
    } else {
      succParent.right = succ.right;
    }

    steps.push({
      tree: cloneTree(currentTree),
      highlightedNodeId: null,
      path: [],
      message: `Deleting original successor node ${succValue} from its parent.`,
      activeLine: 12
    });
  }

  return steps;
};

// Balance Tree: Converts standard BST to a balanced AVL tree
export const balanceBST = (root) => {
  const nodes = getInorderOrder(root);
  const sortedValues = nodes.map(n => n.value);
  if (sortedValues.length === 0) return null;
  
  const buildBalanced = (left, right) => {
    if (left > right) return null;
    const mid = Math.floor((left + right) / 2);
    const node = {
      value: sortedValues[mid],
      id: Math.random().toString(36).substring(2, 9),
      left: null,
      right: null
    };
    node.left = buildBalanced(left, mid - 1);
    node.right = buildBalanced(mid + 1, right);
    return node;
  };
  
  return buildBalanced(0, sortedValues.length - 1);
};
