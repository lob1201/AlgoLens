const algorithmSelect = document.querySelector("#algorithm");
const valuesInput = document.querySelector("#values");
const targetInput = document.querySelector("#target");
const startNodeInput = document.querySelector("#start-node");
const arrayField = document.querySelector("#array-field");
const targetField = document.querySelector("#target-field");
const graphField = document.querySelector("#graph-field");
const visual = document.querySelector("#visual");
const visualTitle = document.querySelector("#visual-title");
const stepCount = document.querySelector("#step-count");
const stepTitle = document.querySelector("#step-title");
const stepDescription = document.querySelector("#step-description");
const complexityTitle = document.querySelector("#complexity-title");
const complexityDescription = document.querySelector("#complexity-description");
const timeComplexity = document.querySelector("#time-complexity");
const spaceComplexity = document.querySelector("#space-complexity");
const legend = document.querySelector("#legend");
const runButton = document.querySelector("#run");
const previousButton = document.querySelector("#previous");
const nextButton = document.querySelector("#next");
const resetButton = document.querySelector("#reset");

let steps = [];
let currentStep = 0;

const information = {
  binary: {
    title: "Binary search",
    description: "Binary search works on a sorted array. It checks the middle element and removes half of the remaining search range after each comparison.",
    time: "O(log n)",
    space: "O(1)"
  },
  bfs: {
    title: "Breadth-first search",
    description: "BFS explores a graph level by level. A queue stores the nodes that have been discovered but not processed yet.",
    time: "O(V + E)",
    space: "O(V)"
  },
  prefix: {
    title: "Prefix sums",
    description: "A prefix sum array stores the sum of all values up to each position. It allows range-sum queries to be answered in constant time after preprocessing.",
    time: "O(n) preprocessing",
    space: "O(n)"
  }
};

function setAlgorithmDetails() {
  const key = algorithmSelect.value;
  const info = information[key];
  const isGraph = key === "bfs";

  arrayField.classList.toggle("hidden", isGraph);
  targetField.classList.toggle("hidden", key !== "binary");
  graphField.classList.toggle("hidden", !isGraph);
  visualTitle.textContent = info.title;
  complexityTitle.textContent = info.title;
  complexityDescription.textContent = info.description;
  timeComplexity.textContent = info.time;
  spaceComplexity.textContent = info.space;
  legend.innerHTML = "";
  reset();
}

function parseValues() {
  const values = valuesInput.value.split(",").map(value => Number(value.trim()));

  if (values.length === 0 || values.some(value => !Number.isFinite(value))) {
    throw new Error("Enter a comma-separated list of valid numbers.");
  }

  return values;
}

function createBinarySteps(values, target) {
  const steps = [];
  let left = 0;
  let right = values.length - 1;

  if (values.some((value, index) => index > 0 && value < values[index - 1])) {
    throw new Error("Binary search requires values sorted in ascending order.");
  }

  while (left <= right) {
    const middle = Math.floor((left + right) / 2);
    const value = values[middle];

    steps.push({
      values,
      left,
      right,
      middle,
      found: value === target ? middle : -1,
      title: `Check index ${middle}`,
      description: `${value} is ${value === target ? "equal to" : value < target ? "smaller than" : "greater than"} ${target}.`
    });

    if (value === target) {
      steps.push({
        values,
        left,
        right,
        middle,
        found: middle,
        title: "Target found",
        description: `${target} was found at index ${middle}.`
      });
      return steps;
    }

    if (value < target) {
      left = middle + 1;
    } else {
      right = middle - 1;
    }
  }

  steps.push({
    values,
    left,
    right,
    middle: -1,
    found: -1,
    title: "Target not found",
    description: `${target} is not present in the array.`
  });

  return steps;
}

function createPrefixSteps(values) {
  const steps = [];
  const prefix = [];

  for (let index = 0; index < values.length; index++) {
    prefix[index] = values[index] + (index === 0 ? 0 : prefix[index - 1]);
    steps.push({
      values: [...values],
      prefix: [...prefix],
      active: index,
      title: `Calculate prefix[${index}]`,
      description: `Add ${values[index]} to the previous prefix sum. The result is ${prefix[index]}.`
    });
  }

  return steps;
}

function createBfsSteps(start) {
  const graph = {
    A: ["B", "C"],
    B: ["A", "D", "E"],
    C: ["A", "F"],
    D: ["B"],
    E: ["B", "F"],
    F: ["C", "E"]
  };

  if (!graph[start]) {
    throw new Error("Choose a start node from A to F.");
  }

  const steps = [];
  const queue = [start];
  const visited = new Set([start]);

  steps.push({
    visited: [...visited],
    queue: [...queue],
    current: "",
    title: "Initialize BFS",
    description: `Start at node ${start}. Add it to the queue and mark it as visited.`
  });

  while (queue.length > 0) {
    const current = queue.shift();

    steps.push({
      visited: [...visited],
      queue: [...queue],
      current,
      title: `Visit node ${current}`,
      description: `Remove ${current} from the queue and inspect its neighbors.`
    });

    for (const neighbor of graph[current]) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
        steps.push({
          visited: [...visited],
          queue: [...queue],
          current,
          title: `Discover node ${neighbor}`,
          description: `${neighbor} is an unvisited neighbor of ${current}. Mark it visited and add it to the queue.`
        });
      }
    }
  }

  steps.push({
    visited: [...visited],
    queue: [],
    current: "",
    title: "BFS complete",
    description: `All reachable nodes were visited: ${[...visited].join(", ")}.`
  });

  return steps;
}

function renderBinary(step) {
  visual.innerHTML = step.values.map((value, index) => {
    let className = "cell";

    if (step.found === index) {
      className += " found";
    } else if (index === step.middle) {
      className += " active";
    } else if (index < step.left || index > step.right) {
      className += " discarded";
    }

    return `<div class="${className}"><small>${index}</small>${value}</div>`;
  }).join("");

  legend.innerHTML = '<span><i class="dot"></i>Middle element</span><span><i class="dot found"></i>Found</span><span><i class="dot discarded"></i>Outside search range</span>';
}

function renderPrefix(step) {
  visual.innerHTML = step.values.map((value, index) => {
    const result = step.prefix[index];
    const className = index === step.active ? "cell active" : "cell";
    return `<div class="${className}"><small>${result === undefined ? "pending" : `sum ${result}`}</small>${value}</div>`;
  }).join("");

  legend.innerHTML = '<span><i class="dot"></i>Current value</span>';
}

function renderBfs(step) {
  const nodes = ["A", "B", "C", "D", "E", "F"];
  visual.innerHTML = nodes.map(node => {
    let className = "cell";

    if (node === step.current) {
      className += " active";
    } else if (step.visited.includes(node)) {
      className += " found";
    }

    return `<div class="${className}"><small>${step.queue.includes(node) ? "queued" : step.visited.includes(node) ? "visited" : "unvisited"}</small>${node}</div>`;
  }).join("");

  legend.innerHTML = `<span>Queue: ${step.queue.length ? step.queue.join(" → ") : "empty"}</span><span>Visited: ${step.visited.join(", ")}</span>`;
}

function showStep(index) {
  if (steps.length === 0) {
    return;
  }

  currentStep = Math.max(0, Math.min(index, steps.length - 1));
  const step = steps[currentStep];

  if (algorithmSelect.value === "binary") {
    renderBinary(step);
  } else if (algorithmSelect.value === "prefix") {
    renderPrefix(step);
  } else {
    renderBfs(step);
  }

  stepTitle.textContent = step.title;
  stepDescription.textContent = step.description;
  stepCount.textContent = `Step ${currentStep + 1} of ${steps.length}`;
  previousButton.disabled = currentStep === 0;
  nextButton.disabled = currentStep === steps.length - 1;
}

function reset() {
  steps = [];
  currentStep = 0;
  visual.className = "visual empty";
  visual.textContent = "Choose an algorithm and press Run.";
  stepTitle.textContent = "Ready";
  stepDescription.textContent = "The explanation for each operation will appear here.";
  stepCount.textContent = "No steps yet";
  previousButton.disabled = true;
  nextButton.disabled = true;
  legend.innerHTML = "";
}

function run() {
  try {
    const key = algorithmSelect.value;

    if (key === "binary") {
      steps = createBinarySteps(parseValues(), Number(targetInput.value));
    } else if (key === "prefix") {
      steps = createPrefixSteps(parseValues());
    } else {
      steps = createBfsSteps(startNodeInput.value.trim().toUpperCase());
    }

    visual.className = "visual";
    showStep(0);
  } catch (error) {
    reset();
    stepTitle.textContent = "Input error";
    stepDescription.textContent = error.message;
  }
}

runButton.addEventListener("click", run);
previousButton.addEventListener("click", () => showStep(currentStep - 1));
nextButton.addEventListener("click", () => showStep(currentStep + 1));
resetButton.addEventListener("click", reset);
algorithmSelect.addEventListener("change", setAlgorithmDetails);

setAlgorithmDetails();
