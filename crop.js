import { Entity } from "./entity.js";

// ---- Crop (collectible) ----
export class Crop extends Entity {
    constructor(x, y, type, score_multiplier) {
        super(x, y, 20, 26);
        this.type = type;
        this.sway = Math.random() * Math.PI * 2;
        this.score_multiplier = score_multiplier;
    }
    update(dt, game) { this.sway += dt * 2; }
    draw(ctx) {
        const { x, y, w, h } = this;
        ctx.strokeStyle = "#2f7d32";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y + h);
        ctx.quadraticCurveTo(x + w / 2 + Math.sin(this.sway) * 3, y + h / 2, x + w / 2, y);
        ctx.stroke();
        if (this.type == 0) {
            ctx.fillStyle = "#f9dfaeff";
        }
        else if (this.type == 1) {
            ctx.fillStyle = "#fb7900ff";
        }
        else if (this.type == 2) {
            ctx.fillStyle = "#faef5cff";
        }
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}