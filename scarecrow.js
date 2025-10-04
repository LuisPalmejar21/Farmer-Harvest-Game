import {Entity} from "./entity.js";

// ---- Scarecrow (obstacle) ----
export class Scarecrow extends Entity {
    constructor(x, y, scarecrow_direction) { 
        super(x, y, 26, 46);
        this.scarecrow_direction = scarecrow_direction; // Direction key | 0: Left, 1: Right, 2: Up, 3: Down
    }
    update(dt, game) { 
        if (this.scarecrow_direction == 0){
            this.x = this.x - (dt * 300);      
        }
        if (this.scarecrow_direction == 1){
            this.x = this.x + (dt * 300);      
        }
        if (this.scarecrow_direction == 2){
            this.y = this.y + (dt * 300);      
        }
        if (this.scarecrow_direction == 3){
            this.y = this.y - (dt * 300);      
        }
    }
    draw(ctx) {
        const { x, y, w, h } = this;
        ctx.fillStyle = "#9b7653";
        ctx.fillRect(x + w / 2 - 3, y, 6, h); // pole
        ctx.fillStyle = "#c28e0e";
        ctx.beginPath(); ctx.arc(x + w / 2, y + 10, 10, 0, Math.PI * 2); ctx.fill(); // head
        ctx.strokeStyle = "#6b4f2a"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, y + 18); ctx.lineTo(x + w, y + 18); ctx.stroke(); // arms
    }

    
}