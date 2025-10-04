import { Crop } from "./crop.js";
import { Farmer } from "./farmer.js";
import { Scarecrow } from "./scarecrow.js";

// =========================
// Farmer Harvest — no libs
// =========================

// ---- Config & helpers ----
const WIDTH = 900, HEIGHT = 540;
const TILE = 30;           // for a subtle grid
const GAME_LEN = 60;       // seconds
const GOAL = 15;           // crops to win

const State = Object.freeze({ MENU: "MENU", PLAYING: "PLAYING", PAUSED: "PAUSED", GAME_OVER: "GAME_OVER", WIN: "WIN" });

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const aabb = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ---- Input (uses .bind to control `this`) ----
class Input {
    constructor(game) {
        this.game = game;
        this.keys = new Set();
        this._onKeyDown = this.onKeyDown.bind(this); // bind #1
        this._onKeyUp = this.onKeyUp.bind(this);   // bind #2
        window.addEventListener("keydown", this._onKeyDown);
        window.addEventListener("keyup", this._onKeyUp);
    }
    onKeyDown(e) {
        if (e.key === "p" || e.key === "P") this.game.togglePause();
        this.keys.add(e.key);
    }
    onKeyUp(e) { this.keys.delete(e.key); }
    dispose = () => {
        window.removeEventListener("keydown", this._onKeyDown);
        window.removeEventListener("keyup", this._onKeyUp);
    }

    /*
    For the dispose function, a bind function is necessary than an arrow function. 
    Binding the function instead will mean the dispose function value is based on the
    argument binded to the dispose function. 
    */
}

// ---- Game ----
class Game {
    constructor(canvas) {
        if (!canvas) {
            console.error("Canvas #game not found. Check index.html IDs.");
            return;
        }
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.state = State.MENU;

        // world
        this.player = new Farmer(WIDTH / 2 - 17, HEIGHT - 80);
        this.crops = [];
        this.obstacles = [];

        // timing
        this.lastTime = 0;
        this.timeLeft = GAME_LEN;
        this.spawnEvery = 0.8;
        this._accumSpawn = 0;

        // score & goal
        this.score = 0;
        this.goal = GOAL;

        // input & resize
        this.input = new Input(this);
        this._onResize = this.onResize.bind(this);
        window.addEventListener("resize", this._onResize);

        // UI
        const get = id => document.getElementById(id) || console.error(`#${id} not found`);
        this.ui = {
            score: get("score"),
            time: get("time"),
            goal: get("goal"),
            status: get("status"),
            start: get("btnStart"),
            reset: get("btnReset"),
        };
        if (this.ui.goal) this.ui.goal.textContent = String(this.goal);
        if (this.ui.start) this.ui.start.addEventListener("click", () => this.start()); // arrow keeps `this`
        if (this.ui.reset) this.ui.reset.addEventListener("click", () => this.reset());

        /* 
        "this" values inside event listeners represent the global functions binded to a
        specific key on the computer. Event listeners are functions to be called when
        a key on the computer keyboard has been pressed. 
        */

        // RAF loop as arrow function → lexical `this`
        this.tick = (ts) => {
            const dt = Math.min((ts - this.lastTime) / 1000, 0.033); // ~30ms cap
            this.lastTime = ts;
            this.update(dt);
            this.render();
            requestAnimationFrame(this.tick);
        };

        /* 
        "this" values inside a RAF loop represent the global wait time for the
        next frame of the game to be displayed.
        */
    }

    onResize() {
        // fixed canvas size for simplicity; handle DPR here if desired
    }

    start = () => {
        if (this.state === State.MENU || this.state === State.GAME_OVER || this.state === State.WIN) {
            this.reset();
            this.state = State.PLAYING;
            if (this.ui.status) this.ui.status.textContent = "Playing…";
            requestAnimationFrame(this.tick);
        } else if (this.state === State.PAUSED) {
            this.state = State.PLAYING;
            if (this.ui.status) this.ui.status.textContent = "Playing…";
        }
    }

    reset = () => {
        this.state = State.MENU;
        this.player = new Farmer(WIDTH / 2 - 17, HEIGHT - 80);
        this.crops.length = 0;
        this.obstacles.length = 0;
        this.score = 0;
        this.timeLeft = GAME_LEN;
        this._accumSpawn = 0;
        this.lastTime = performance.now();
        this.syncUI();
        if (this.ui.status) this.ui.status.textContent = "Menu";
    }

    /*
    For the reset function, a bind function is necessary than an arrow function. 
    Binding the function instead will mean calling the reset function, just reset() 
    will be binded to the reset() function inside the Game class, which makes it easier
    for development of a global reset function.
    */

    togglePause = () => {
        if (this.state === State.PLAYING) {
            this.state = State.PAUSED;
            if (this.ui.status) this.ui.status.textContent = "Paused";
        } else if (this.state === State.PAUSED) {
            this.state = State.PLAYING;
            if (this.ui.status) this.ui.status.textContent = "Playing…";
        }
    }

    syncUI = () => {
        if (this.ui.score) this.ui.score.textContent = String(this.score);
        if (this.ui.time) this.ui.time.textContent = Math.ceil(this.timeLeft);
        if (this.ui.goal) this.ui.goal.textContent = String(this.goal);
    }

    spawnCrop = () => {
        const gx = Math.floor(Math.random() * ((WIDTH - 2 * TILE) / TILE)) * TILE + TILE;
        const gy = Math.floor(Math.random() * ((HEIGHT - 2 * TILE) / TILE)) * TILE + TILE;
        const c_type = Math.floor(Math.random() * 3); // Crop type key | 0: Wheat, 1: Pumpkin, 2: Golden Apple
        if (c_type == 0){
            this.crops.push(new Crop(gx, gy, c_type, 1));
        }
        else if (c_type == 1){
            this.crops.push(new Crop(gx, gy, c_type, 3));
        }
        else if (c_type == 2){
            this.crops.push(new Crop(gx, gy, c_type, 5));
        }
    }

    spawnScarecrow = () => {
        const gx = Math.floor(Math.random() * ((WIDTH - 2 * TILE) / TILE)) * TILE + TILE;
        const gy = Math.floor(Math.random() * ((HEIGHT - 2 * TILE) / TILE)) * TILE + TILE;
        const directiontype = Math.floor(Math.random() * 4); // Direction key | 0: Left, 1: Right, 2: Up, 3: Down
         if (directiontype == 0){
            this.obstacles.push(new Scarecrow(WIDTH, gy, directiontype));
        }
        else if (directiontype == 1){
            this.obstacles.push(new Scarecrow(-(WIDTH), gy, directiontype));
        }
        else if (directiontype == 2){
            this.obstacles.push(new Scarecrow(gx, -(HEIGHT), directiontype));
        }
        else if (directiontype == 3){
            this.obstacles.push(new Scarecrow(gx, HEIGHT, directiontype));
        }
    }

    update(dt) {
        if (this.state !== State.PLAYING) return;

        // countdown
        this.timeLeft = clamp(this.timeLeft - dt, 0, GAME_LEN);
        if (this.timeLeft <= 0) {
            this.state = (this.score >= this.goal) ? State.WIN : State.GAME_OVER;
            if (this.ui.status) this.ui.status.textContent = (this.state === State.WIN) ? "You Win!" : "Game Over";
            this.syncUI();
            return;
        }

        // player
        this.player.handleInput(this.input);
        this.player.update(dt, this);

        /*
        "this" in a method reference, such as "handleInput(this.input)" bounds on making
        the handleInput(this.input) method call globalized. The parameter inside is also
        globalized.
        */

        // spawn crops
        this._accumSpawn += dt;
        while (this._accumSpawn >= this.spawnEvery) {
            this._accumSpawn -= this.spawnEvery;
            this.spawnCrop();
            this.spawnScarecrow();
        }

        // collect crops
        const collected = this.crops.filter(c => aabb(this.player, c));     // arrow #1
        if (collected.length) {
            collected.forEach(c => c.dead = true);                             // arrow #2
            collected.forEach(c => this.score += c.score_multiplier);          // arrow adding scores depending on the crop type.                            
            if (this.ui.score) this.ui.score.textContent = String(this.score);
            if (this.score >= this.goal) {
                this.state = State.WIN;
                if (this.ui.status) this.ui.status.textContent = "You Win!";
            }
        }
        this.crops = this.crops.filter(c => !c.dead);                        // arrow #3
        this.crops.forEach(c => c.update(dt, this)); 
        
        // Detect obstacle collision
        const collided = this.obstacles.filter(o => aabb(this.player, o));     // arrow #1
        if (collided.length) {
            collided.forEach(o => o.dead = true);                             // arrow #2
            collided.forEach(o => this.timeLeft -= 10);          // arrow adding scores depending on the crop type.                            
            if (this.ui.time) this.ui.time.textContent = String(this.timeLeft);
        }
        this.obstacles = this.obstacles.filter(o => !o.dead); 
        this.obstacles.forEach(o => o.update(dt, this));                         // arrow #4

        // timer UI
        if (this.ui.time) this.ui.time.textContent = Math.ceil(this.timeLeft);
    }

    render = () => {
        const ctx = this.ctx;
        if (!ctx) return;

        ctx.clearRect(0, 0, WIDTH, HEIGHT);

        // field background (grid)
        ctx.fillStyle = "#dff0d5";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.strokeStyle = "#c7e0bd";
        ctx.lineWidth = 1;
        for (let y = TILE; y < HEIGHT; y += TILE) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
        }
        for (let x = TILE; x < WIDTH; x += TILE) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke();
        }

        // crops, obstacles, farmer
        this.crops.forEach(c => c.draw(ctx));                                 // arrow #5
        this.obstacles.forEach(o => o.draw(ctx));                             // arrow #6
        this.player.draw(ctx);

        // state labels
        ctx.fillStyle = "#333";
        ctx.font = "16px system-ui, sans-serif";
        if (this.state === State.MENU) {
            ctx.fillText("Press Start to play", 20, 28);
        } else if (this.state === State.PAUSED) {
            ctx.fillText("Paused (press P to resume)", 20, 28);
        } else if (this.state === State.GAME_OVER) {
            ctx.fillText("Time up! Press Reset to return to Menu", 20, 28);
        } else if (this.state === State.WIN) {
            ctx.fillText("Harvest complete! Press Reset for another round", 20, 28);
        }
    }

    dispose = () => {
        this.input.dispose();
        window.removeEventListener("resize", this._onResize);
    }
}

// Question 1, Part A
/*
If every anonymous callback function is changed to an arrow function, "this" variables
inside the function will refer to variables in the class scope. For example, if we change
the dispose function to an arrow function, this.input will be refered to the this.input
varible inside the Game class.
*/

// ---- Boot ----
const canvas = document.getElementById("game");
const game = new Game(canvas);
// Click "Start" in the UI to begin.
