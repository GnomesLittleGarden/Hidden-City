document.addEventListener("DOMContentLoaded", async () => {
  const map = L.map("map").setView([53.5461, -113.4938], 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap",
  }).addTo(map);
  
  map.on("click", (e) => console.log("Clicked:", e.latlng.toString()));

  // Load JSON
  const res = await fetch("data/locations.json");
  const spots = await res.json();

  const allMarkers = [];

spots.forEach(({ name, lat, lng, lore, type }) => {
  const icon = customIcons[type] ?? customIcons.default;
  const marker = L.marker([lat, lng], { icon })
    .addTo(map)
    .bindPopup(`<h3>${name}</h3><p>${lore}</p>`)
    .on("click", () => addToSidebar({ name, lore, type }));

  // Save extra info to marker object for easy access
  marker._spotName = name;
  marker._spotType = type;

  allMarkers.push(marker);
});
function highlightQuestMarkers() {
  const opmQuest = gameState.quests?.find(q => q.id === 'opm_drink_flipper' && !q.completed);
  allMarkers.forEach(marker => {
    if (marker._icon) marker._icon.classList.remove('marker-highlight');
    if (opmQuest && opmQuest.progress < 2) {
      if ((marker._spotName === 'OPM' && opmQuest.progress === 0) ||
          (marker._spotType === 'skate' && opmQuest.progress === 1)) {
        if (marker._icon) marker._icon.classList.add('marker-highlight');
      }
    }
  });
}

  // Initialize UI
  initializeUI();
  updateAllDisplays();
  highlightQuestMarkers();
});

// --- simple sidebar updater ---
function addToSidebar({ name, lore }) {
  const side = document.getElementById("sidebar");
  if (side) {
    side.innerHTML = `<h2>${name}</h2><p>${lore}</p>`;
  }
}

const makeIcon = (fname) =>
  L.icon({
    iconUrl: `assets/icons/${fname}`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -28],
  });

const customIcons = {
  crow:    makeIcon("crow.png"),
  nature:  makeIcon("nature.png"),
  default: makeIcon("default.png"),
  home:    makeIcon("home.png"),
  cookie:  makeIcon("cookie.png"),
  Gre:     makeIcon("Gre.png"),
  luna:    makeIcon("luna.png"),
  skate:   makeIcon("skate.png"),
  mustsee: makeIcon("mustsee.png"),
  quest:   makeIcon("quest.png"),
  train:   makeIcon("train.png"),
  OPM:     makeIcon("OPM.png")
};

const layers = { crow: L.layerGroup(), nature: L.layerGroup() };
L.control.layers(null, { "Crow Lore": layers.crow, "Green Mysteries": layers.nature }).addTo(map);
Object.values(layers).forEach(g => g.addTo(map));

// ===== Enhanced Game State =====
let gameState = {
  playerCash: 50.0,
  playerXP: 0,
  inventory: {},
  quests: [
    {
      id: 'welcome',
      title: 'Welcome Explorer',
      description: 'Explore your first location to begin your journey',
      reward: '$10 + 25 XP',
      completed: false,
      progress: 0,
      maxProgress: 1
    },
    {
      id: 'opm_drink_flipper',
      title: 'Drink Flipper',
      description: 'Buy drinks at OPM and sell them at the Skatepark for a profit.',
      reward: '$10 profit + 15 XP',
      completed: false,
      progress: 0,
      maxProgress: 2 // 1: bought, 2: sold
    }
  ],

  discoveredLocations: []
};

// Item database with metadata
const itemDatabase = {
  'shiny_coin': { name: 'Shiny Coin', icon: '🪙', value: 5, rarity: 'common' },
  'crow_feather': { name: 'Crow Feather', icon: '🪶', value: 15, rarity: 'uncommon' },
  'mystery_key': { name: 'Mystery Key', icon: '🗝️', value: 50, rarity: 'rare' },
  'ancient_scroll': { name: 'Ancient Scroll', icon: '📜', value: 100, rarity: 'epic' },
  'giant_cookie': { name: 'Giant Cookie', icon: '🍪', value: 25, rarity: 'uncommon' },
  'train_ticket': { name: 'Train Ticket', icon: '🎫', value: 10, rarity: 'common' },
  'nature_essence': { name: 'Nature Essence', icon: '🌿', value: 30, rarity: 'uncommon' },
  'skateboard': { name: 'Skateboard', icon: '🛹', value: 75, rarity: 'rare' },
  'drink': { name: 'Drink', icon: '🥤', value: 8, rarity: 'common' },

};

// ===== UI Management =====
function initializeUI() {
  // Panel toggles
  document.getElementById('inventory-toggle').addEventListener('click', () => {
    togglePanel('inventory-panel');
  });
  
  document.getElementById('quest-toggle').addEventListener('click', () => {
    togglePanel('quest-panel');
  });
  
  // Theme toggle
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  
  // Update clock
  updateClock();
  setInterval(updateClock, 60000); // Update every minute
}

function togglePanel(panelId) {
  const panel = document.getElementById(panelId);
  panel.classList.toggle('collapsed');
}

function toggleTheme() {
  const btn = document.getElementById('theme-toggle');
  const isLight = document.body.classList.toggle('light-mode');
  btn.textContent = isLight ? '🌞' : '🌙';
}
  // Add theme switching logic here if needed

function updateClock() {
  const now = new Date();
  const timeString = now.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: false 
  });
  document.getElementById('clock-val').textContent = timeString;
}

// ===== Enhanced Inventory System =====
function updateInventoryDisplay() {
  const grid = document.getElementById('inventory-grid');
  const totalItems = Object.values(gameState.inventory).reduce((sum, qty) => sum + qty, 0);
  const totalValue = Object.entries(gameState.inventory).reduce((sum, [item, qty]) => {
    const itemData = itemDatabase[item];
    return sum + (itemData ? itemData.value * qty : 0);
  }, 0);
  
  // Update counts
  document.getElementById('inventory-count').textContent = totalItems;
  document.getElementById('total-items').textContent = totalItems;
  document.getElementById('total-value').textContent = `$${totalValue.toFixed(2)}`;
  
  // Clear and rebuild grid
  grid.innerHTML = '';
  
  Object.entries(gameState.inventory).forEach(([itemId, quantity]) => {
    const itemData = itemDatabase[itemId];
    if (!itemData || quantity <= 0) return;
    
    const itemElement = document.createElement('div');
    itemElement.className = 'inventory-item';
    itemElement.innerHTML = `
      <span class="item-icon">${itemData.icon}</span>
      <div class="item-name">${itemData.name}</div>
      <div class="item-quantity">${quantity}</div>
    `;
    
    // Add click handler for item interaction
    itemElement.addEventListener('click', () => {
      showItemActions(itemId, itemData);
    });
    
    grid.appendChild(itemElement);
  });
  
  // Show empty state if no items
  if (totalItems === 0) {
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: rgba(255,255,255,0.5); padding: 20px; font-size: 12px;">No items yet<br>Explore locations to find treasures!</div>';
  }
}

function showItemActions(itemId, itemData) {
  const canSell = itemData.value > 0;
  const actions = [];
  
  if (canSell) {
    actions.push(`Sell for $${itemData.value}`);
  }
  actions.push('Use', 'Cancel');
  
  const action = prompt(`${itemData.name}\n\nWhat would you like to do?\n\n${actions.map((a, i) => `${i + 1}. ${a}`).join('\n')}`);
  
  if (action === '1' && canSell) {
    sellItem(itemId, itemData.value);
  } else if (action === '2') {
    useItem(itemId);
  }
}

function addItem(itemId, quantity = 1) {
  if (!itemDatabase[itemId]) {
    console.warn(`Unknown item: ${itemId}`);
    return;
  }
  
  gameState.inventory[itemId] = (gameState.inventory[itemId] || 0) + quantity;
  updateAllDisplays();
  
  const itemData = itemDatabase[itemId];
  showNotification(`Found ${itemData.icon} ${itemData.name} x${quantity}!`);
}

function removeItem(itemId, quantity = 1) {
  if (!gameState.inventory[itemId] || gameState.inventory[itemId] < quantity) {
    return false;
  }
  
  gameState.inventory[itemId] -= quantity;
  if (gameState.inventory[itemId] <= 0) {
    delete gameState.inventory[itemId];
  }
  
  updateAllDisplays();
  return true;
}

function sellItem(itemId, price) {
  if (removeItem(itemId, 1)) {
    gameState.playerCash += price;
    updateAllDisplays();
    showNotification(`Sold for $${price}!`);
  }
}

function useItem(itemId) {
  const itemData = itemDatabase[itemId];
  
  switch(itemId) {
    case 'giant_cookie':
      if (removeItem(itemId, 1)) {
        gameState.playerXP += 10;
        showNotification(`Ate cookie! +10 XP`);
      }
      break;
    case 'mystery_key':
      showNotification(`The key glows mysteriously... perhaps it opens something special?`);
      break;
    case 'train_ticket':
      showNotification(`A valid train ticket - this could be useful for transportation!`);
      break;
    default:
      showNotification(`You examine the ${itemData.name} closely.`);
  }
  
  updateAllDisplays();
}

// ===== Quest System =====
function updateQuestDisplay() {
  const questList = document.getElementById('quest-list');
  questList.innerHTML = '';

  gameState.quests.forEach(quest => {
    const questElement = document.createElement('div');
    questElement.className = `quest-item ${quest.completed ? 'completed' : ''} ${quest.difficulty || 'normal'}`;
    
    const progressBar = quest.maxProgress > 1 ? 
      `<div class="quest-progress-bar">
        <div class="quest-progress-fill" style="width: ${(quest.progress / quest.maxProgress) * 100}%;"></div>
        <span class="quest-progress-text">${quest.progress}/${quest.maxProgress}</span>
      </div>` : '';

    const difficultyBadge = quest.difficulty ? 
      `<span class="difficulty-badge ${quest.difficulty}">${quest.difficulty.toUpperCase()}</span>` : '';

    questElement.innerHTML = `
      <div class="quest-header">
        <div class="quest-title">${quest.title} ${quest.completed ? '✓' : ''}</div>
        ${difficultyBadge}
      </div>
      <div class="quest-description">${quest.description}</div>
      ${progressBar}
      <div class="quest-reward">🎁 ${quest.reward}</div>
      ${quest.isCustom ? '<div class="quest-custom-badge">Custom Quest</div>' : ''}
    `;
    
    // Add delete button for custom quests
    if (quest.isCustom && !quest.completed) {
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-quest-btn';
      deleteBtn.innerHTML = '🗑️';
      deleteBtn.title = 'Delete quest';
      deleteBtn.onclick = (e) => {
        e.stopPropagation();
        if (confirm(`Delete quest "${quest.title}"?`)) {
          gameState.quests = gameState.quests.filter(q => q.id !== quest.id);
          updateAllDisplays();
          highlightQuestMarkers();
          showNotification('Quest deleted');
        }
      };
      questElement.appendChild(deleteBtn);
    }
    
    questList.appendChild(questElement);
  });

  if (gameState.quests.length === 0) {
    questList.innerHTML = `
      <div id="empty-quest-message" style="text-align: center; color: rgba(255,255,255,0.5); padding: 20px; font-size: 12px; cursor:pointer; border: 2px dashed rgba(0,212,255,0.3); border-radius: 8px; margin: 10px; transition: all 0.2s ease;" 
           onmouseover="this.style.borderColor='rgba(0,212,255,0.6)'; this.style.backgroundColor='rgba(0,212,255,0.1)'" 
           onmouseout="this.style.borderColor='rgba(0,212,255,0.3)'; this.style.backgroundColor='transparent'"
           onclick="document.getElementById('quest-creator').style.display='flex'">
        <div style="font-size: 16px; margin-bottom: 8px;">🎯</div>
        <div style="font-weight: bold; margin-bottom: 4px;">No Active Quests</div>
        <div style="margin-bottom: 12px;">Click here to create your first quest!</div>
        <button onclick="event.stopPropagation(); document.getElementById('quest-creator').style.display='flex'" 
                style="padding: 8px 16px; background: rgba(0,212,255,0.2); border: 1px solid rgba(0,212,255,0.5); border-radius: 4px; color: #00d4ff; font-size: 11px; cursor: pointer; transition: all 0.2s ease;"
                onmouseover="this.style.background='rgba(0,212,255,0.3)'"
                onmouseout="this.style.background='rgba(0,212,255,0.2)'">
          Create Your First Quest
        </button>
      </div>
    `;
  }

  const activeQuests = gameState.quests.filter(q => !q.completed);
  document.getElementById('quest-count').textContent = activeQuests.length;
}

function completeQuest(questId) {
  const quest = gameState.quests.find(q => q.id === questId);
  if (quest && !quest.completed) {
    quest.completed = true;
    quest.progress = quest.maxProgress;
    
    // Award rewards
    if (quest.id === 'welcome') {
      gameState.playerCash += 10;
      gameState.playerXP += 25;
    }
    
    showNotification(`Quest Complete: ${quest.title}!`);
    updateAllDisplays();
  }
}

// ===== Display Updates =====
function updateAllDisplays() {
  // Update cash and XP
  document.getElementById('cash-val').textContent = gameState.playerCash.toFixed(2);
  document.getElementById('xp-val').textContent = gameState.playerXP;
  
  // Update inventory and quests
  updateInventoryDisplay();
  updateQuestDisplay();
}

// ===== Utility Functions =====
function showNotification(message) {
  // Create notification element
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: rgba(0, 212, 255, 0.9);
    color: #000;
    padding: 12px 16px;
    border-radius: 8px;
    font-family: 'Inter', sans-serif;
    font-size: 13px;
    font-weight: 500;
    z-index: 10000;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    transform: translateX(100%);
    transition: transform 0.3s ease;
  `;
  
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => {
    notification.style.transform = 'translateX(0)';
  }, 100);
  
  // Remove after 3 seconds
  setTimeout(() => {
    notification.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 300);
  }, 3000);
}

// ===== Location Interaction =====
function visitLocation(locationName, locationType) {
  if (!gameState.discoveredLocations.includes(locationName)) {
    gameState.discoveredLocations.push(locationName);
    gameState.playerXP += 5;

    // Welcome quest logic
    if (gameState.discoveredLocations.length === 1) completeQuest('welcome');
  }

  // ===== OPM Drink Flipper Quest Logic =====
  const opmQuest = gameState.quests.find(q => q.id === 'opm_drink_flipper' && !q.completed);

  // At OPM: buy a drink
  if (locationType === 'OPM' && opmQuest && opmQuest.progress === 0) {
    if (gameState.playerCash >= 5) {
      gameState.playerCash -= 5;
      addItem('drink', 1);
      opmQuest.progress = 1;
      showNotification('Bought a drink at OPM! Take it to the Skatepark.');
    } else {
      showNotification('You need $5 to buy a drink!');
    }
  }

  // At Skatepark: sell drink
  if (locationType === 'skate' && opmQuest && opmQuest.progress === 1) {
    if (gameState.inventory['drink'] && gameState.inventory['drink'] > 0) {
      removeItem('drink', 1);
      gameState.playerCash += 15;
      gameState.playerXP += 15;
      opmQuest.progress = 2;
      opmQuest.completed = true;
      showNotification('Sold the drink at Skatepark for $15! (+15 XP)');
      updateAllDisplays();
    } else {
      showNotification('You need a drink to sell!');
    }
  }

  updateAllDisplays();
}

// ===== Enhanced Buying/Selling =====
function buyItem(itemId, cost) {
  if (gameState.playerCash < cost) {
    showNotification("Not enough cash!");
    return false;
  }
  
  gameState.playerCash -= cost;
  addItem(itemId);
  showNotification(`Purchased ${itemDatabase[itemId].name} for ${cost}!`);
  updateAllDisplays();
  return true;
}

// ===== Cheat Functions for Testing =====
window.gameDebug = {
  addCash: (amount) => {
    gameState.playerCash += amount;
    updateAllDisplays();
    showNotification(`Added ${amount}`);
  },
  addXP: (amount) => {
    gameState.playerXP += amount;
    updateAllDisplays();
    showNotification(`Added ${amount} XP`);
  },
  addItem: (itemId, qty = 1) => {
    addItem(itemId, qty);
  },
  listItems: () => {
    console.log('Available items:', Object.keys(itemDatabase));
  },
  clearInventory: () => {
    gameState.inventory = {};
    updateAllDisplays();
    showNotification('Inventory cleared');
  },
  showState: () => {
    console.log('Current game state:', gameState);
  }
};

// Override the original addToSidebar to include location interaction
function addToSidebar({ name, lore, type }) {
  visitLocation(name, type || 'default');
  
  const side = document.getElementById("sidebar");
  if (side) {
    side.innerHTML = `<h2>${name}</h2><p>${lore}</p>`;
  }
}
// ===== Quest Creator UI =====
function createQuestCreatorUI() {
  const questCreatorHTML = `
    <div id="quest-creator" class="quest-creator-modal" style="display: none;">
      <div class="quest-creator-content">
        <div class="quest-creator-header">
          <h3>Create New Quest</h3>
          <button id="close-quest-creator" class="close-btn">×</button>
        </div>
        
        <form id="quest-form">
          <div class="form-group">
            <label for="quest-title">Quest Title:</label>
            <input type="text" id="quest-title" placeholder="Enter quest name..." required>
          </div>
          
          <div class="form-group">
            <label for="quest-description">Description:</label>
            <textarea id="quest-description" placeholder="Describe what the player needs to do..." required></textarea>
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label for="quest-type">Quest Type:</label>
              <select id="quest-type" required>
                <option value="visit">Visit Location</option>
                <option value="collect">Collect Items</option>
                <option value="multi-visit">Visit Multiple Locations</option>
                <option value="buy-sell">Buy & Sell</option>
                <option value="explore">Exploration</option>
              </select>
            </div>
            
            <div class="form-group">
              <label for="quest-difficulty">Difficulty:</label>
              <select id="quest-difficulty">
                <option value="easy">Easy</option>
                <option value="normal">Normal</option>
                <option value="hard">Hard</option>
                <option value="epic">Epic</option>
              </select>
            </div>
          </div>
          
          <div class="form-group" id="target-locations-group">
            <label for="target-locations">Target Locations:</label>
            <div id="location-checkboxes" class="checkbox-group">
              <!-- Will be populated dynamically -->
            </div>
          </div>
          
          <div class="form-group" id="target-items-group" style="display: none;">
            <label for="target-items">Target Items:</label>
            <div id="item-checkboxes" class="checkbox-group">
              <!-- Will be populated dynamically -->
            </div>
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label for="cash-reward">Cash Reward ($):</label>
              <input type="number" id="cash-reward" min="0" step="0.01" value="25">
            </div>
            
            <div class="form-group">
              <label for="xp-reward">XP Reward:</label>
              <input type="number" id="xp-reward" min="0" value="50">
            </div>
          </div>
          
          <div class="form-group">
            <label for="item-reward">Item Reward (optional):</label>
            <select id="item-reward">
              <option value="">None</option>
              <!-- Will be populated with available items -->
            </select>
          </div>
          
          <div class="form-actions">
            <button type="button" id="cancel-quest">Cancel</button>
            <button type="submit" id="create-quest">Create Quest</button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', questCreatorHTML);
  initializeQuestCreator();
}

function initializeQuestCreator() {
  const modal = document.getElementById('quest-creator');
  const closeBtn = document.getElementById('close-quest-creator');
  const cancelBtn = document.getElementById('cancel-quest');
  const form = document.getElementById('quest-form');
  const questType = document.getElementById('quest-type');
  
  // Close modal handlers
  [closeBtn, cancelBtn].forEach(btn => {
    btn.addEventListener('click', () => {
      modal.style.display = 'none';
      form.reset();
    });
  });
  
  // Quest type change handler
  questType.addEventListener('change', updateQuestFormFields);
  
  // Form submission
  form.addEventListener('submit', handleQuestCreation);
  
  // Populate form options
  populateLocationOptions();
  populateItemOptions();
  
  // Initial form setup
  updateQuestFormFields();
}

function populateLocationOptions() {
  // You'll need to modify this based on your locations data structure
  const locationCheckboxes = document.getElementById('location-checkboxes');
  
  // Example locations - replace with your actual location data
  const locations = [
    { name: 'OPM', type: 'OPM' },
    { name: 'Skateboard Park', type: 'skate' },
    { name: 'Cookie House', type: 'cookie' },
    { name: 'Luna Café', type: 'luna' },
    { name: 'Green Space', type: 'nature' },
    { name: 'Train Station', type: 'train' },
    { name: 'Crow\'s Nest', type: 'crow' }
  ];
  
  locationCheckboxes.innerHTML = locations.map(loc => `
    <label class="checkbox-item">
      <input type="checkbox" name="target-location" value="${loc.name}" data-type="${loc.type}">
      <span>${loc.name}</span>
    </label>
  `).join('');
}

function populateItemOptions() {
  const itemCheckboxes = document.getElementById('item-checkboxes');
  const itemRewardSelect = document.getElementById('item-reward');
  
  const items = Object.entries(itemDatabase);
  
  // For collection targets
  itemCheckboxes.innerHTML = items.map(([id, data]) => `
    <label class="checkbox-item">
      <input type="checkbox" name="target-item" value="${id}" data-quantity="1">
      <span>${data.icon} ${data.name}</span>
      <input type="number" min="1" max="10" value="1" class="quantity-input" 
             onchange="this.previousElementSibling.previousElementSibling.dataset.quantity = this.value">
    </label>
  `).join('');
  
  // For rewards
  itemRewardSelect.innerHTML = '<option value="">None</option>' + 
    items.map(([id, data]) => `<option value="${id}">${data.icon} ${data.name}</option>`).join('');
}

function updateQuestFormFields() {
  const questType = document.getElementById('quest-type').value;
  const locationsGroup = document.getElementById('target-locations-group');
  const itemsGroup = document.getElementById('target-items-group');
  
  // Show/hide relevant fields based on quest type
  locationsGroup.style.display = ['visit', 'multi-visit', 'buy-sell', 'explore'].includes(questType) ? 'block' : 'none';
  itemsGroup.style.display = questType === 'collect' ? 'block' : 'none';
}

function handleQuestCreation(e) {
  e.preventDefault();
  
  const formData = new FormData(e.target);
  const questData = {
    title: formData.get('quest-title'),
    description: formData.get('quest-description'),
    type: formData.get('quest-type'),
    difficulty: formData.get('quest-difficulty'),
    cashReward: parseFloat(formData.get('cash-reward')) || 0,
    xpReward: parseInt(formData.get('xp-reward')) || 0,
    itemReward: formData.get('item-reward') || null
  };
  
  // Get selected locations
  const selectedLocations = Array.from(document.querySelectorAll('input[name="target-location"]:checked'))
    .map(input => ({
      name: input.value,
      type: input.dataset.type
    }));
  
  // Get selected items
  const selectedItems = Array.from(document.querySelectorAll('input[name="target-item"]:checked'))
    .map(input => ({
      id: input.value,
      quantity: parseInt(input.dataset.quantity) || 1
    }));
  
  // Create the quest
  const newQuest = createCustomQuest(questData, selectedLocations, selectedItems);
  
  if (newQuest) {
    gameState.quests.push(newQuest);
    updateAllDisplays();
    highlightQuestMarkers();
    showNotification(`Quest "${questData.title}" created!`);
    
    // Close modal
    document.getElementById('quest-creator').style.display = 'none';
    document.getElementById('quest-form').reset();
  }
}

// ===== Enhanced Quest System =====
function createCustomQuest(questData, targetLocations, targetItems) {
  const questId = `custom_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Calculate max progress based on quest type
  let maxProgress = 1;
  if (questData.type === 'multi-visit') {
    maxProgress = targetLocations.length;
  } else if (questData.type === 'collect') {
    maxProgress = targetItems.reduce((sum, item) => sum + item.quantity, 0);
  } else if (questData.type === 'buy-sell') {
    maxProgress = 2; // Buy then sell
  } else if (questData.type === 'explore') {
    maxProgress = targetLocations.length;
  }
  
  const difficultyMultipliers = {
    easy: 1,
    normal: 1.5,
    hard: 2,
    epic: 3
  };
  
  const multiplier = difficultyMultipliers[questData.difficulty] || 1;
  
  return {
    id: questId,
    title: questData.title,
    description: questData.description,
    type: questData.type,
    difficulty: questData.difficulty,
    reward: `$${(questData.cashReward * multiplier).toFixed(2)} + ${Math.floor(questData.xpReward * multiplier)} XP${questData.itemReward ? ` + ${itemDatabase[questData.itemReward]?.name || 'Item'}` : ''}`,
    completed: false,
    progress: 0,
    maxProgress: maxProgress,
    targetLocations: targetLocations,
    targetItems: targetItems,
    rewards: {
      cash: questData.cashReward * multiplier,
      xp: Math.floor(questData.xpReward * multiplier),
      item: questData.itemReward
    },
    isCustom: true
  };
}

// Enhanced quest progress tracking
function checkQuestProgress(locationName, locationType, actionType = 'visit') {
  gameState.quests.forEach(quest => {
    if (quest.completed) return;
    
    switch (quest.type) {
      case 'visit':
        if (quest.targetLocations.some(loc => loc.name === locationName)) {
          quest.progress = quest.maxProgress;
          completeCustomQuest(quest.id);
        }
        break;
        
      case 'multi-visit':
        const visitedLocs = quest.visitedLocations || [];
        if (quest.targetLocations.some(loc => loc.name === locationName) && 
            !visitedLocs.includes(locationName)) {
          visitedLocs.push(locationName);
          quest.visitedLocations = visitedLocs;
          quest.progress = visitedLocs.length;
          if (quest.progress >= quest.maxProgress) {
            completeCustomQuest(quest.id);
          }
        }
        break;
        
      case 'explore':
        // Similar to multi-visit but focuses on discovery
        const exploredLocs = quest.exploredLocations || [];
        if (quest.targetLocations.some(loc => loc.name === locationName) && 
            !exploredLocs.includes(locationName)) {
          exploredLocs.push(locationName);
          quest.exploredLocations = exploredLocs;
          quest.progress = exploredLocs.length;
          if (quest.progress >= quest.maxProgress) {
            completeCustomQuest(quest.id);
          }
        }
        break;
    }
  });
}

function checkItemQuestProgress(itemId, quantity, actionType) {
  gameState.quests.forEach(quest => {
    if (quest.completed || quest.type !== 'collect') return;
    
    if (quest.targetItems.some(item => item.id === itemId)) {
      const itemProgress = quest.itemProgress || {};
      
      if (actionType === 'add') {
        itemProgress[itemId] = (itemProgress[itemId] || 0) + quantity;
      } else if (actionType === 'remove') {
        itemProgress[itemId] = Math.max(0, (itemProgress[itemId] || 0) - quantity);
      }
      
      quest.itemProgress = itemProgress;
      
      // Calculate total progress
      quest.progress = quest.targetItems.reduce((total, targetItem) => {
        const current = itemProgress[targetItem.id] || 0;
        return total + Math.min(current, targetItem.quantity);
      }, 0);
      
      if (quest.progress >= quest.maxProgress) {
        completeCustomQuest(quest.id);
      }
    }
  });
}

function completeCustomQuest(questId) {
  const quest = gameState.quests.find(q => q.id === questId);
  if (!quest || quest.completed) return;
  
  quest.completed = true;
  quest.progress = quest.maxProgress;
  
  // Award rewards
  if (quest.rewards) {
    if (quest.rewards.cash > 0) {
      gameState.playerCash += quest.rewards.cash;
    }
    if (quest.rewards.xp > 0) {
      gameState.playerXP += quest.rewards.xp;
    }
    if (quest.rewards.item && itemDatabase[quest.rewards.item]) {
      addItem(quest.rewards.item, 1);
    }
  }
  
  showNotification(`Quest Complete: ${quest.title}! 🎉`);
  updateAllDisplays();
  highlightQuestMarkers();
}

// Enhanced marker highlighting
function highlightQuestMarkers() {
  // Clear existing highlights
  allMarkers.forEach(marker => {
    if (marker._icon) marker._icon.classList.remove('marker-highlight', 'marker-epic', 'marker-hard');
  });
  
  // Apply highlights for active quests
  gameState.quests.forEach(quest => {
    if (quest.completed) return;
    
    if (quest.targetLocations) {
      quest.targetLocations.forEach(targetLoc => {
        const marker = allMarkers.find(m => m._spotName === targetLoc.name);
        if (marker && marker._icon) {
          marker._icon.classList.add('marker-highlight');
          
          // Add difficulty-based styling
          if (quest.difficulty === 'epic') {
            marker._icon.classList.add('marker-epic');
          } else if (quest.difficulty === 'hard') {
            marker._icon.classList.add('marker-hard');
          }
        }
      });
    }
  });
  
  // Original OPM quest logic (keep existing functionality)
  const opmQuest = gameState.quests?.find(q => q.id === 'opm_drink_flipper' && !q.completed);
  if (opmQuest && opmQuest.progress < 2) {
    allMarkers.forEach(marker => {
      if ((marker._spotName === 'OPM' && opmQuest.progress === 0) ||
          (marker._spotType === 'skate' && opmQuest.progress === 1)) {
        if (marker._icon) marker._icon.classList.add('marker-highlight');
      }
    });
  }
}

// Add create quest button to quest panel
function addCreateQuestButton() {
  const questPanel = document.getElementById('quest-panel');
  const questHeader = document.getElementById('quest-toggle');
  
  // Add create button to header
  const createBtn = document.createElement('button');
  createBtn.id = 'create-quest-btn';
  createBtn.className = 'create-quest-btn';
  createBtn.innerHTML = '+ New Quest';
  createBtn.title = 'Create a new quest';
  
  createBtn.addEventListener('click', (e) => {
    e.stopPropagation(); // Prevent panel toggle
    document.getElementById('quest-creator').style.display = 'flex';
  });
  
  questHeader.appendChild(createBtn);

  // Make the quest panel header clickable to open quest creator (single click)
  questHeader.addEventListener('click', (e) => {
    // Only open if not clicking the toggle arrow or the create button
    if (!e.target.classList.contains('toggle-arrow') && 
        !e.target.classList.contains('create-quest-btn') &&
        !e.target.closest('.create-quest-btn')) {
      document.getElementById('quest-creator').style.display = 'flex';
      e.stopPropagation();
    }
  });
  
  // Also make the quest content area clickable when empty
  const questContent = document.getElementById('quest-content');
  questContent.addEventListener('click', (e) => {
    // Only open if clicking in empty space and no quests exist
    if (gameState.quests.length === 0 && 
        !e.target.closest('.quest-item') && 
        !e.target.closest('button')) {
      document.getElementById('quest-creator').style.display = 'flex';
    }
  });
}

// Enhanced location visit function
function visitLocation(locationName, locationType) {
  if (!gameState.discoveredLocations.includes(locationName)) {
    gameState.discoveredLocations.push(locationName);
    gameState.playerXP += 5;

    // Welcome quest logic
    if (gameState.discoveredLocations.length === 1) completeQuest('welcome');
  }

  // Check custom quest progress
  checkQuestProgress(locationName, locationType, 'visit');

  // ===== OPM Drink Flipper Quest Logic (existing) =====
  const opmQuest = gameState.quests.find(q => q.id === 'opm_drink_flipper' && !q.completed);

  // At OPM: buy a drink
  if (locationType === 'OPM' && opmQuest && opmQuest.progress === 0) {
    if (gameState.playerCash >= 5) {
      gameState.playerCash -= 5;
      addItem('drink', 1);
      opmQuest.progress = 1;
      showNotification('Bought a drink at OPM! Take it to the Skatepark.');
    } else {
      showNotification('You need $5 to buy a drink!');
    }
  }

  // At Skatepark: sell drink
  if (locationType === 'skate' && opmQuest && opmQuest.progress === 1) {
    if (gameState.inventory['drink'] && gameState.inventory['drink'] > 0) {
      removeItem('drink', 1);
      gameState.playerCash += 15;
      gameState.playerXP += 15;
      opmQuest.progress = 2;
      opmQuest.completed = true;
      showNotification('Sold the drink at Skatepark for $15! (+15 XP)');
    } else {
      showNotification('You need a drink to sell!');
    }
  }

  updateAllDisplays();
  highlightQuestMarkers();
}

// Enhanced addItem function to check quest progress
const originalAddItem = addItem;
function addItem(itemId, quantity = 1) {
  originalAddItem(itemId, quantity);
  checkItemQuestProgress(itemId, quantity, 'add');
}

// Enhanced removeItem function to check quest progress
const originalRemoveItem = removeItem;
function removeItem(itemId, quantity = 1) {
  const success = originalRemoveItem(itemId, quantity);
  if (success) {
    checkItemQuestProgress(itemId, quantity, 'remove');
  }
  return success;
}

// Initialize the quest creator when the page loads
document.addEventListener("DOMContentLoaded", () => {
  // Your existing initialization code...
  
  // Add quest creator
  setTimeout(() => {
    createQuestCreatorUI();
    addCreateQuestButton();
  }, 100);
});



