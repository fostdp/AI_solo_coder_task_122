class AirTrafficControl {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.isPlaying = false;
    this.isReplaying = false;
    this.score = 0;
    this.time = 0;
    this.mistakes = 0;
    this.level = 1;
    this.planes = [];
    this.runways = [];
    this.terrainZones = [];
    this.powerUps = [];
    this.activePowerUps = [];
    this.currentPath = null;
    this.isDrawing = false;
    this.selectedPlane = null;
    this.lastTime = 0;
    this.spawnTimer = 0;
    this.initialSpawnInterval = 4000;
    this.minSpawnInterval = 1000;
    this.gameStartTime = 0;
    this.animationId = null;
    this.replayData = null;
    this.replayTimer = 0;
    this.replayIndex = 0;
    this.replayPlanes = [];
    this.currentRunwayLayout = 'default';
    
    this.powerUpTimer = 0;
    this.powerUpInterval = 15000;
    this.isPaused = false;
    this.pauseRemainingTime = 0;
    
    this.colors = {
      red: '#e94560',
      green: '#4ade80',
      blue: '#3b82f6',
      yellow: '#fbbf24',
      purple: '#a78bfa'
    };
    
    this.colorKeys = ['red', 'green', 'blue'];
    
    this.powerUpTypes = {
      pause: { name: '时间冻结', color: '#06b6d4', icon: '⏸', duration: 3000 },
      eliminate: { name: '同色消除', color: '#f97316', icon: '💥' }
    };
    
    this.terrainTypes = {
      storm: { name: '暴风雨', color: 'rgba(100, 100, 150, 0.5)', speedMultiplier: 0.5 },
      turbulence: { name: '乱流区', color: 'rgba(200, 150, 50, 0.4)', speedMultiplier: 0.7 }
    };
    
    this.runwayLayouts = {
      default: this.getDefaultRunwayConfig.bind(this),
      parallel: this.getParallelRunwayConfig.bind(this),
      triangle: this.getTriangleRunwayConfig.bind(this),
      cross: this.getCrossRunwayConfig.bind(this)
    };
    
    this.init();
  }

  init() {
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
    this.setupEventListeners();
    this.setupUI();
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    if (this.isPlaying) {
      this.createRunways();
      this.createTerrainZones();
    }
  }

  setupEventListeners() {
    document.getElementById('start-btn').addEventListener('click', () => this.startGame());
    document.getElementById('restart-btn').addEventListener('click', () => this.restartGame());
    document.getElementById('replay-btn').addEventListener('click', () => this.startReplay());
    document.getElementById('exit-replay-btn').addEventListener('click', () => this.exitReplay());

    const layoutSelect = document.getElementById('layout-select');
    if (layoutSelect) {
      layoutSelect.addEventListener('change', (e) => {
        this.currentRunwayLayout = e.target.value;
        if (this.isPlaying) {
          this.createRunways();
          this.createTerrainZones();
        }
      });
    }

    this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
    this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
    this.canvas.addEventListener('mouseleave', (e) => this.handleMouseUp(e));

    this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
    this.canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
    this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: false });
  }

  setupUI() {
    const replayBtn = document.getElementById('replay-btn');
    const exitReplayBtn = document.getElementById('exit-replay-btn');
    if (replayBtn) replayBtn.style.display = 'none';
    if (exitReplayBtn) exitReplayBtn.style.display = 'none';
  }

  getDefaultRunwayConfig() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    return [
      { x: w * 0.15, y: h * 0.7, width: 40, length: 200, color: 'red', angle: Math.PI / 4, label: '红' },
      { x: w * 0.85, y: h * 0.7, width: 40, length: 200, color: 'green', angle: -Math.PI / 4, label: '绿' },
      { x: w * 0.5, y: h * 0.85, width: 40, length: 200, color: 'blue', angle: 0, label: '蓝' }
    ];
  }

  getParallelRunwayConfig() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    return [
      { x: w * 0.3, y: h * 0.75, width: 40, length: 250, color: 'red', angle: 0, label: '红' },
      { x: w * 0.5, y: h * 0.75, width: 40, length: 250, color: 'green', angle: 0, label: '绿' },
      { x: w * 0.7, y: h * 0.75, width: 40, length: 250, color: 'blue', angle: 0, label: '蓝' }
    ];
  }

  getTriangleRunwayConfig() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    return [
      { x: w * 0.2, y: h * 0.6, width: 40, length: 180, color: 'red', angle: Math.PI / 3, label: '红' },
      { x: w * 0.8, y: h * 0.6, width: 40, length: 180, color: 'green', angle: -Math.PI / 3, label: '绿' },
      { x: w * 0.5, y: h * 0.85, width: 40, length: 180, color: 'blue', angle: 0, label: '蓝' }
    ];
  }

  getCrossRunwayConfig() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    return [
      { x: w * 0.5, y: h * 0.6, width: 40, length: 250, color: 'red', angle: 0, label: '红' },
      { x: w * 0.5, y: h * 0.6, width: 40, length: 250, color: 'green', angle: Math.PI / 2, label: '绿' },
      { x: w * 0.5, y: h * 0.85, width: 40, length: 200, color: 'blue', angle: 0, label: '蓝' }
    ];
  }

  createRunways() {
    this.runways = [];
    const layoutConfig = this.runwayLayouts[this.currentRunwayLayout];
    if (layoutConfig) {
      this.runways = layoutConfig();
    } else {
      this.runways = this.getDefaultRunwayConfig();
    }
  }

  createTerrainZones() {
    this.terrainZones = [];
    const w = this.canvas.width;
    const h = this.canvas.height;

    this.terrainZones.push({
      type: 'storm',
      x: w * 0.3,
      y: h * 0.3,
      radius: 80,
      ...this.terrainTypes.storm
    });

    this.terrainZones.push({
      type: 'turbulence',
      x: w * 0.7,
      y: h * 0.35,
      radius: 60,
      ...this.terrainTypes.turbulence
    });
  }

  startGame() {
    document.getElementById('start-screen').style.display = 'none';
    document.getElementById('game-over-screen').style.display = 'none';
    const replayBtn = document.getElementById('replay-btn');
    if (replayBtn) replayBtn.style.display = 'none';
    
    this.isPlaying = true;
    this.isReplaying = false;
    this.score = 0;
    this.time = 0;
    this.mistakes = 0;
    this.level = 1;
    this.planes = [];
    this.powerUps = [];
    this.activePowerUps = [];
    this.spawnTimer = 0;
    this.powerUpTimer = 0;
    this.isPaused = false;
    this.pauseRemainingTime = 0;
    this.gameStartTime = performance.now();
    this.lastTime = performance.now();
    
    this.replayData = {
      startTime: this.gameStartTime,
      planes: [],
      events: []
    };
    
    this.updateUI();
    this.createRunways();
    this.createTerrainZones();
    this.gameLoop();
  }

  restartGame() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    this.startGame();
  }

  gameLoop(timestamp = performance.now()) {
    if (!this.isPlaying && !this.isReplaying) return;

    if (this.isReplaying) {
      this.updateReplay(timestamp);
      this.render();
      this.animationId = requestAnimationFrame((t) => this.gameLoop(t));
      return;
    }

    const deltaTime = timestamp - this.lastTime;
    this.lastTime = timestamp;

    this.update(deltaTime);
    this.render();

    this.animationId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  update(deltaTime) {
    if (this.isPaused) {
      this.pauseRemainingTime -= deltaTime;
      if (this.pauseRemainingTime <= 0) {
        this.isPaused = false;
        this.pauseRemainingTime = 0;
      }
      return;
    }

    this.time = Math.floor((performance.now() - this.gameStartTime) / 1000);
    
    const levelThresholds = [0, 30, 60, 100, 150, 200];
    for (let i = levelThresholds.length - 1; i >= 0; i--) {
      if (this.time >= levelThresholds[i]) {
        this.level = i + 1;
        break;
      }
    }

    this.updateUI();

    const spawnInterval = Math.max(
      this.minSpawnInterval,
      this.initialSpawnInterval - (this.level - 1) * 500
    );

    this.spawnTimer += deltaTime;
    if (this.spawnTimer >= spawnInterval) {
      this.spawnPlane();
      this.spawnTimer = 0;
    }

    this.powerUpTimer += deltaTime;
    if (this.powerUpTimer >= this.powerUpInterval && this.powerUps.length < 2) {
      this.spawnPowerUp();
      this.powerUpTimer = 0;
    }

    for (let i = this.planes.length - 1; i >= 0; i--) {
      const plane = this.planes[i];
      this.updatePlane(plane, deltaTime);
      this.checkLanding(plane);
      this.checkOutOfBounds(plane);
      this.checkTerrainZone(plane);
      
      if (plane.removed) {
        if (this.replayData) {
          this.replayData.events.push({
            time: performance.now() - this.replayData.startTime,
            type: 'removePlane',
            planeId: plane.id
          });
        }
        this.planes.splice(i, 1);
      }
    }

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const powerUp = this.powerUps[i];
      powerUp.lifetime -= deltaTime;
      if (powerUp.lifetime <= 0) {
        this.powerUps.splice(i, 1);
      }
    }

    this.checkCollisions();
    this.recordPlanePositions();
  }

  spawnPlane() {
    const colorIndex = Math.floor(Math.random() * this.colorKeys.length);
    const color = this.colorKeys[colorIndex];
    
    const side = Math.floor(Math.random() * 4);
    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;
    
    let x, y, angle;
    const margin = 50;

    switch (side) {
      case 0:
        x = margin + Math.random() * (canvasWidth - 2 * margin);
        y = -30;
        angle = Math.PI / 2 + (Math.random() - 0.5) * 0.5;
        break;
      case 1:
        x = canvasWidth + 30;
        y = margin + Math.random() * (canvasHeight * 0.6);
        angle = Math.PI + (Math.random() - 0.5) * 0.5;
        break;
      case 2:
        x = margin + Math.random() * (canvasWidth - 2 * margin);
        y = -30;
        angle = Math.PI / 2 + (Math.random() - 0.5) * 0.5;
        break;
      case 3:
        x = -30;
        y = margin + Math.random() * (canvasHeight * 0.6);
        angle = 0 + (Math.random() - 0.5) * 0.5;
        break;
    }

    const baseSpeed = 60;
    const speedMultiplier = 1 + (this.level - 1) * 0.15;
    const speed = baseSpeed * speedMultiplier;

    const plane = {
      id: 'plane_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      x: x,
      y: y,
      angle: angle,
      speed: speed,
      baseSpeed: speed,
      color: color,
      size: 20,
      path: [],
      pathIndex: 0,
      selected: false,
      removed: false,
      opacity: 1,
      inTerrain: false,
      terrainType: null
    };

    this.planes.push(plane);

    if (this.replayData) {
      this.replayData.events.push({
        time: performance.now() - this.replayData.startTime,
        type: 'spawnPlane',
        plane: { ...plane }
      });
    }
  }

  spawnPowerUp() {
    const types = Object.keys(this.powerUpTypes);
    const type = types[Math.floor(Math.random() * types.length)];
    const config = this.powerUpTypes[type];
    
    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;
    
    const powerUp = {
      id: 'powerup_' + Date.now(),
      type: type,
      x: 100 + Math.random() * (canvasWidth - 200),
      y: 100 + Math.random() * (canvasHeight * 0.5 - 100),
      radius: 25,
      lifetime: 10000,
      pulsePhase: 0,
      ...config
    };

    this.powerUps.push(powerUp);
  }

  updatePlane(plane, deltaTime) {
    const dt = deltaTime / 1000;
    
    let currentSpeed = plane.baseSpeed;
    plane.inTerrain = false;
    plane.terrainType = null;

    for (const zone of this.terrainZones) {
      const dist = this.distanceToPoint(plane.x, plane.y, zone.x, zone.y);
      if (dist < zone.radius) {
        currentSpeed = plane.baseSpeed * zone.speedMultiplier;
        plane.inTerrain = true;
        plane.terrainType = zone.type;
        break;
      }
    }

    plane.speed = currentSpeed;

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const powerUp = this.powerUps[i];
      const dist = this.distanceToPoint(plane.x, plane.y, powerUp.x, powerUp.y);
      if (dist < powerUp.radius + plane.size) {
        this.activatePowerUp(powerUp, plane);
        this.powerUps.splice(i, 1);
      }
    }

    if (plane.path.length > 0 && plane.pathIndex < plane.path.length) {
      const target = plane.path[plane.pathIndex];
      const dx = target.x - plane.x;
      const dy = target.y - plane.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < 10) {
        plane.pathIndex++;
      } else {
        const targetAngle = Math.atan2(dy, dx);
        let angleDiff = targetAngle - plane.angle;
        while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
        while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
        
        const rotationSpeed = 2;
        if (Math.abs(angleDiff) < 0.1) {
          plane.angle = targetAngle;
        } else {
          plane.angle += Math.sign(angleDiff) * rotationSpeed * dt;
        }
      }
    }

    plane.x += Math.cos(plane.angle) * plane.speed * dt;
    plane.y += Math.sin(plane.angle) * plane.speed * dt;
  }

  activatePowerUp(powerUp, plane) {
    if (powerUp.type === 'pause') {
      this.isPaused = true;
      this.pauseRemainingTime = powerUp.duration;
      this.activePowerUps.push({
        type: 'pause',
        remainingTime: powerUp.duration,
        startTime: performance.now()
      });
    } else if (powerUp.type === 'eliminate') {
      const targetColor = plane.color;
      let eliminated = 0;
      
      for (let i = this.planes.length - 1; i >= 0; i--) {
        const p = this.planes[i];
        if (p.color === targetColor && p.id !== plane.id) {
          p.removed = true;
          eliminated++;
          this.score += 50;
        }
      }
      
      this.updateUI();
    }
  }

  checkTerrainZone(plane) {
    for (const zone of this.terrainZones) {
      const dist = this.distanceToPoint(plane.x, plane.y, zone.x, zone.y);
      if (dist < zone.radius) {
        plane.inTerrain = true;
        plane.terrainType = zone.type;
        return;
      }
    }
    plane.inTerrain = false;
    plane.terrainType = null;
  }

  checkLanding(plane) {
    for (const runway of this.runways) {
      if (plane.color !== runway.color) continue;

      if (this.isPointInRotatedRect(
        plane.x, plane.y,
        runway.x, runway.y,
        runway.length, runway.width,
        runway.angle
      )) {
        let angleMatch = false;
        const angleDiff = Math.abs(plane.angle - runway.angle);
        const angleDiffOpposite = Math.abs(angleDiff - Math.PI);
        
        if (angleDiff < 0.8 || angleDiffOpposite < 0.8) {
          angleMatch = true;
        }

        const distToCenter = this.distanceToPoint(
          plane.x, plane.y,
          this.getRunwayCenter(runway).x,
          this.getRunwayCenter(runway).y
        );

        if (angleMatch || distToCenter < 25) {
          this.score += 100;
          plane.removed = true;
          this.updateUI();
          return;
        }
      }
    }
  }

  isPointInRotatedRect(px, py, rx, ry, rWidth, rHeight, angle) {
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    
    const halfWidth = rWidth / 2;
    const halfHeight = rHeight / 2;
    
    const localX = cos * (px - rx) - sin * (py - ry);
    const localY = sin * (px - rx) + cos * (py - ry);
    
    return (localX >= -halfWidth && localX <= halfWidth &&
            localY >= -halfHeight && localY <= halfHeight);
  }

  distanceToPoint(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  checkOutOfBounds(plane) {
    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;
    const margin = 100;

    if (plane.x < -margin || plane.x > canvasWidth + margin ||
        plane.y < -margin || plane.y > canvasHeight + margin) {
      this.addMistake();
      plane.removed = true;
    }
  }

  checkCollisions() {
    for (let i = 0; i < this.planes.length; i++) {
      for (let j = i + 1; j < this.planes.length; j++) {
        const plane1 = this.planes[i];
        const plane2 = this.planes[j];

        if (plane1.removed || plane2.removed) continue;

        const dx = plane1.x - plane2.x;
        const dy = plane1.y - plane2.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < plane1.size + plane2.size) {
          this.addMistake();
          plane1.removed = true;
          plane2.removed = true;
        }
      }
    }
  }

  addMistake() {
    this.mistakes++;
    this.score = Math.max(0, this.score - 50);
    this.updateUI();

    if (this.replayData) {
      this.replayData.events.push({
        time: performance.now() - this.replayData.startTime,
        type: 'mistake',
        mistakeCount: this.mistakes
      });
    }

    if (this.mistakes >= 3) {
      this.gameOver();
    }
  }

  gameOver() {
    this.isPlaying = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }

    if (this.replayData) {
      this.replayData.endTime = performance.now();
      this.replayData.finalScore = this.score;
      this.replayData.finalTime = this.time;
    }

    document.getElementById('game-over-screen').style.display = 'flex';
    document.getElementById('final-score').textContent = this.score;
    document.getElementById('final-time').textContent = this.time;
    
    const replayBtn = document.getElementById('replay-btn');
    if (replayBtn) replayBtn.style.display = 'inline-block';

    this.saveRecord();
  }

  async saveRecord() {
    const recordStatus = document.getElementById('record-status');
    if (recordStatus) {
      recordStatus.textContent = '保存记录中...';
      recordStatus.style.color = '#aaa';
    }

    try {
      const response = await fetch('/api/record', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          score: this.score,
          time: this.time
        })
      });

      if (response.ok && recordStatus) {
        recordStatus.textContent = '记录已保存！';
        recordStatus.style.color = '#4ade80';
      } else if (recordStatus) {
        recordStatus.textContent = '保存失败';
        recordStatus.style.color = '#e94560';
      }
    } catch (error) {
      if (recordStatus) {
        recordStatus.textContent = '保存失败';
        recordStatus.style.color = '#e94560';
      }
    }
  }

  recordPlanePositions() {
    if (!this.replayData) return;

    const currentTime = performance.now() - this.replayData.startTime;
    
    for (const plane of this.planes) {
      if (!plane.removed) {
        if (!this.replayData.planes[plane.id]) {
          this.replayData.planes[plane.id] = {
            color: plane.color,
            positions: []
          };
        }
        
        this.replayData.planes[plane.id].positions.push({
          time: currentTime,
          x: plane.x,
          y: plane.y,
          angle: plane.angle
        });
      }
    }
  }

  startReplay() {
    if (!this.replayData) return;

    document.getElementById('game-over-screen').style.display = 'none';
    document.getElementById('replay-screen').style.display = 'flex';
    
    this.isReplaying = true;
    this.isPlaying = false;
    this.replayPlanes = [];
    this.replayTimer = 0;
    this.replayIndex = 0;
    
    this.createRunways();
    this.createTerrainZones();
    
    this.replayStartTime = performance.now();
    this.lastTime = performance.now();
    
    this.gameLoop();
  }

  updateReplay(timestamp) {
    const deltaTime = timestamp - this.lastTime;
    this.lastTime = timestamp;
    
    this.replayTimer += deltaTime;
    const totalDuration = this.replayData.endTime - this.replayData.startTime;
    
    if (this.replayTimer > totalDuration) {
      this.exitReplay();
      return;
    }

    const replayTime = this.replayTimer;

    for (const planeId in this.replayData.planes) {
      const planeData = this.replayData.planes[planeId];
      const positions = planeData.positions;
      
      if (positions.length === 0) continue;

      let replayPlane = this.replayPlanes.find(p => p.id === planeId);
      
      if (!replayPlane && replayTime >= positions[0].time) {
        replayPlane = {
          id: planeId,
          color: planeData.color,
          x: positions[0].x,
          y: positions[0].y,
          angle: positions[0].angle,
          size: 20,
          opacity: 1
        };
        this.replayPlanes.push(replayPlane);
      }

      if (replayPlane) {
        for (let i = 0; i < positions.length - 1; i++) {
          if (replayTime >= positions[i].time && replayTime <= positions[i + 1].time) {
            const t = (replayTime - positions[i].time) / (positions[i + 1].time - positions[i].time);
            replayPlane.x = positions[i].x + (positions[i + 1].x - positions[i].x) * t;
            replayPlane.y = positions[i].y + (positions[i + 1].y - positions[i].y) * t;
            replayPlane.angle = positions[i].angle + (positions[i + 1].angle - positions[i].angle) * t;
            break;
          }
        }
      }
    }

    document.getElementById('replay-time').textContent = Math.floor(this.replayTimer / 1000);
  }

  exitReplay() {
    this.isReplaying = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    
    document.getElementById('replay-screen').style.display = 'none';
    document.getElementById('game-over-screen').style.display = 'flex';
    
    this.replayPlanes = [];
  }

  updateUI() {
    const scoreEl = document.getElementById('score');
    const timeEl = document.getElementById('time');
    const levelEl = document.getElementById('level');
    
    if (scoreEl) scoreEl.textContent = this.score;
    if (timeEl) timeEl.textContent = this.time;
    if (levelEl) levelEl.textContent = this.level;

    const hearts = document.getElementById('hearts');
    if (hearts) {
      let heartsHTML = '';
      for (let i = 0; i < 3; i++) {
        if (i < this.mistakes) {
          heartsHTML += '<span class="heart empty">❤</span>';
        } else {
          heartsHTML += '<span class="heart">❤</span>';
        }
      }
      hearts.innerHTML = heartsHTML;
    }
  }

  handleMouseDown(e) {
    if (!this.isPlaying || this.isPaused) return;

    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const clickedPlane = this.findPlaneAt(x, y);
    if (clickedPlane) {
      this.selectedPlane = clickedPlane;
      clickedPlane.selected = true;
      clickedPlane.path = [];
      clickedPlane.pathIndex = 0;
      this.isDrawing = true;
      this.currentPath = [{ x, y }];
    }
  }

  handleMouseMove(e) {
    if (!this.isPlaying || !this.isDrawing || this.isPaused) return;

    const rect = this.canvas.getBoundingClientRect();
    let x = e.clientX - rect.left;
    let y = e.clientY - rect.top;

    const margin = 20;
    x = Math.max(margin, Math.min(this.canvas.width - margin, x));
    y = Math.max(margin, Math.min(this.canvas.height - margin, y));

    if (this.currentPath) {
      const lastPoint = this.currentPath[this.currentPath.length - 1];
      const dx = x - lastPoint.x;
      const dy = y - lastPoint.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > 15) {
        this.currentPath.push({ x, y });
        if (this.selectedPlane) {
          this.selectedPlane.path.push({ x, y });
        }
      }
    }
  }

  handleMouseUp(e) {
    if (this.isDrawing && this.selectedPlane) {
      this.selectedPlane.selected = false;
      this.selectedPlane = null;
    }
    this.isDrawing = false;
    this.currentPath = null;
  }

  handleTouchStart(e) {
    e.preventDefault();
    if (!this.isPlaying || this.isPaused) return;

    const touch = e.touches[0];
    const rect = this.canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    const clickedPlane = this.findPlaneAt(x, y);
    if (clickedPlane) {
      this.selectedPlane = clickedPlane;
      clickedPlane.selected = true;
      clickedPlane.path = [];
      clickedPlane.pathIndex = 0;
      this.isDrawing = true;
      this.currentPath = [{ x, y }];
    }
  }

  handleTouchMove(e) {
    e.preventDefault();
    if (!this.isPlaying || !this.isDrawing || this.isPaused) return;

    const touch = e.touches[0];
    const rect = this.canvas.getBoundingClientRect();
    let x = touch.clientX - rect.left;
    let y = touch.clientY - rect.top;

    const margin = 20;
    x = Math.max(margin, Math.min(this.canvas.width - margin, x));
    y = Math.max(margin, Math.min(this.canvas.height - margin, y));

    if (this.currentPath) {
      const lastPoint = this.currentPath[this.currentPath.length - 1];
      const dx = x - lastPoint.x;
      const dy = y - lastPoint.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > 15) {
        this.currentPath.push({ x, y });
        if (this.selectedPlane) {
          this.selectedPlane.path.push({ x, y });
        }
      }
    }
  }

  handleTouchEnd(e) {
    e.preventDefault();
    if (this.isDrawing && this.selectedPlane) {
      this.selectedPlane.selected = false;
      this.selectedPlane = null;
    }
    this.isDrawing = false;
    this.currentPath = null;
  }

  findPlaneAt(x, y) {
    for (const plane of this.planes) {
      const dx = plane.x - x;
      const dy = plane.y - y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < plane.size * 2) {
        return plane;
      }
    }
    return null;
  }

  getRunwayCenter(runway) {
    return {
      x: runway.x + Math.cos(runway.angle) * runway.length / 2,
      y: runway.y + Math.sin(runway.angle) * runway.length / 2
    };
  }

  render() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.drawBackground();
    this.drawTerrainZones();
    this.drawRunways();
    
    if (this.isReplaying) {
      this.drawReplayPlanePaths();
    } else {
      this.drawPlanePaths();
      
      if (this.currentPath && this.currentPath.length > 1) {
        this.drawPath(this.currentPath, this.selectedPlane ? this.selectedPlane.color : 'white', 0.8);
      }
      
      this.drawPowerUps();
    }

    if (this.isReplaying) {
      this.drawReplayPlanes();
    } else {
      this.drawPlanes();
    }

    if (this.isPaused) {
      this.drawPauseOverlay();
    }
  }

  drawBackground() {
    const gradient = this.ctx.createRadialGradient(
      this.canvas.width / 2,
      this.canvas.height / 2,
      0,
      this.canvas.width / 2,
      this.canvas.height / 2,
      this.canvas.width / 2
    );
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#0f0f1a');
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    this.ctx.lineWidth = 1;
    const gridSize = 50;

    for (let x = 0; x < this.canvas.width; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.canvas.height);
      this.ctx.stroke();
    }

    for (let y = 0; y < this.canvas.height; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.canvas.width, y);
      this.ctx.stroke();
    }
  }

  drawTerrainZones() {
    for (const zone of this.terrainZones) {
      this.ctx.save();
      
      const gradient = this.ctx.createRadialGradient(
        zone.x, zone.y, 0,
        zone.x, zone.y, zone.radius
      );
      gradient.addColorStop(0, zone.color);
      gradient.addColorStop(1, 'transparent');
      
      this.ctx.fillStyle = gradient;
      this.ctx.beginPath();
      this.ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
      this.ctx.fill();
      
      this.ctx.strokeStyle = zone.type === 'storm' ? 'rgba(100, 100, 200, 0.6)' : 'rgba(200, 150, 50, 0.6)';
      this.ctx.lineWidth = 2;
      this.ctx.setLineDash([5, 5]);
      this.ctx.beginPath();
      this.ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
      
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      this.ctx.font = '12px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(zone.name, zone.x, zone.y + 4);
      
      this.ctx.restore();
    }
  }

  drawRunways() {
    for (const runway of this.runways) {
      this.ctx.save();
      this.ctx.translate(runway.x, runway.y);
      this.ctx.rotate(runway.angle);

      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      this.ctx.fillRect(-runway.length / 2, -runway.width / 2, runway.length, runway.width);

      this.ctx.strokeStyle = this.colors[runway.color];
      this.ctx.lineWidth = 3;
      this.ctx.strokeRect(-runway.length / 2, -runway.width / 2, runway.length, runway.width);

      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      this.ctx.font = '12px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(runway.label, 0, 4);

      this.ctx.restore();
    }
  }

  drawPowerUps() {
    for (const powerUp of this.powerUps) {
      this.ctx.save();
      
      const pulse = Math.sin(performance.now() / 200 + powerUp.pulsePhase) * 0.2 + 1;
      const radius = powerUp.radius * pulse;
      
      const gradient = this.ctx.createRadialGradient(
        powerUp.x, powerUp.y, 0,
        powerUp.x, powerUp.y, radius
      );
      gradient.addColorStop(0, powerUp.color);
      gradient.addColorStop(0.5, powerUp.color + '80');
      gradient.addColorStop(1, 'transparent');
      
      this.ctx.fillStyle = gradient;
      this.ctx.beginPath();
      this.ctx.arc(powerUp.x, powerUp.y, radius, 0, Math.PI * 2);
      this.ctx.fill();
      
      this.ctx.strokeStyle = powerUp.color;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(powerUp.x, powerUp.y, powerUp.radius, 0, Math.PI * 2);
      this.ctx.stroke();
      
      this.ctx.font = '20px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(powerUp.icon, powerUp.x, powerUp.y);
      
      this.ctx.restore();
    }
  }

  drawPlanePaths() {
    for (const plane of this.planes) {
      if (plane.path.length > 0) {
        const fullPath = [{ x: plane.x, y: plane.y }, ...plane.path.slice(plane.pathIndex)];
        this.drawPath(fullPath, plane.color, 0.5);
      }
    }
  }

  drawReplayPlanePaths() {
    for (const plane of this.replayPlanes) {
      const planeData = this.replayData.planes[plane.id];
      if (planeData && planeData.positions.length > 10) {
        const currentTime = this.replayTimer;
        const pathPoints = planeData.positions
          .filter(p => p.time <= currentTime)
          .map(p => ({ x: p.x, y: p.y }));
        
        if (pathPoints.length > 1) {
          this.drawPath(pathPoints, plane.color, 0.3);
        }
      }
    }
  }

  drawPath(points, color, opacity = 1) {
    if (points.length < 2) return;

    this.ctx.save();
    this.ctx.globalAlpha = opacity;
    this.ctx.strokeStyle = this.colors[color] || color;
    this.ctx.lineWidth = 3;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    this.ctx.setLineDash([10, 5]);

    this.ctx.beginPath();
    this.ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length; i++) {
      this.ctx.lineTo(points[i].x, points[i].y);
    }

    this.ctx.stroke();

    this.ctx.setLineDash([]);
    const lastPoint = points[points.length - 1];
    this.ctx.beginPath();
    this.ctx.arc(lastPoint.x, lastPoint.y, 5, 0, Math.PI * 2);
    this.ctx.fillStyle = this.colors[color] || color;
    this.ctx.fill();

    this.ctx.restore();
  }

  drawPlanes() {
    for (const plane of this.planes) {
      this.drawPlane(plane);
    }
  }

  drawReplayPlanes() {
    for (const plane of this.replayPlanes) {
      this.drawPlane(plane);
    }
  }

  drawPlane(plane) {
    this.ctx.save();
    this.ctx.translate(plane.x, plane.y);
    this.ctx.rotate(plane.angle);
    this.ctx.globalAlpha = plane.opacity;

    const size = plane.size;
    this.ctx.fillStyle = this.colors[plane.color];
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    this.ctx.lineWidth = 1;

    this.ctx.beginPath();
    this.ctx.moveTo(size, 0);
    this.ctx.lineTo(-size / 2, -size / 3);
    this.ctx.lineTo(-size / 3, 0);
    this.ctx.lineTo(-size / 2, size / 3);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.stroke();

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    this.ctx.beginPath();
    this.ctx.ellipse(-size / 2, 0, size / 6, size / 8, 0, 0, Math.PI * 2);
    this.ctx.fill();

    if (plane.inTerrain) {
      this.ctx.strokeStyle = plane.terrainType === 'storm' ? '#6495ed' : '#daa520';
      this.ctx.lineWidth = 2;
      this.ctx.setLineDash([3, 3]);
      this.ctx.beginPath();
      this.ctx.arc(0, 0, size * 1.3, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }

    if (plane.selected) {
      this.ctx.strokeStyle = 'white';
      this.ctx.lineWidth = 2;
      this.ctx.setLineDash([5, 3]);
      this.ctx.beginPath();
      this.ctx.arc(0, 0, size * 1.5, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }

    this.ctx.restore();
  }

  drawPauseOverlay() {
    this.ctx.save();
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    this.ctx.fillStyle = '#06b6d4';
    this.ctx.font = 'bold 48px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('⏸ 时间冻结中...', this.canvas.width / 2, this.canvas.height / 2);
    
    this.ctx.font = '24px Arial';
    this.ctx.fillStyle = 'white';
    this.ctx.fillText(`剩余 ${Math.ceil(this.pauseRemainingTime / 1000)} 秒`, this.canvas.width / 2, this.canvas.height / 2 + 50);
    
    this.ctx.restore();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new AirTrafficControl();
});
