const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// High-DPI対応
const scale = window.devicePixelRatio || 1;
canvas.width = 480 * scale;
canvas.height = 320 * scale;
canvas.style.width = "480px";
canvas.style.height = "320px";
ctx.scale(scale, scale);

const backgroundImage = new Image();
const clearImage = new Image();
backgroundImage.src = 'a.png';
clearImage.src = 'b.png';

const ballRadius = 10;
let x = canvas.width / (2 * scale);
let y = canvas.height / scale - 30;
const ballSpeed = 4;
let dx = ballSpeed * Math.sin(0);
let dy = -ballSpeed * Math.cos(0);

const paddleHeight = 10;
const paddleWidth = 75;
let paddleX = (canvas.width/scale - paddleWidth) / 2;
let rightPressed = false;
let leftPressed = false;

const brickRowCount = 4;
const brickColumnCount = 3;
const brickWidth = 75;
const brickHeight = 20;
const brickPadding = 10;
const brickOffsetTop = 30;
const brickOffsetLeft = (canvas.width/scale - (brickColumnCount * (brickWidth + brickPadding) - brickPadding)) / 2;

let bricks = [];
for (let c = 0; c < brickColumnCount; c++) {
    bricks[c] = [];
    for (let r = 0; r < brickRowCount; r++) {
        bricks[c][r] = { x: 0, y: 0, status: 1 };
    }
}

const obstacles = [
    { x: canvas.width/scale / 2 - 25, y: canvas.height/scale / 2 - 10, width: 50, height: 20 }
];

let gameCleared = false;

// 音声ファイル
const bounceSound = new Audio('bounce.mp3');
const clearSound = new Audio('clear.mp3');
const gameOverSound = new Audio('gameover.mp3');

// キーボードイベント
document.addEventListener("keydown", keyDownHandler);
document.addEventListener("keyup", keyUpHandler);

// タッチイベント
let isTouching = false;
let touchX = 0;

canvas.addEventListener('touchstart', handleTouchStart);
canvas.addEventListener('touchmove', handleTouchMove);
canvas.addEventListener('touchend', handleTouchEnd);

// マウスイベント
canvas.addEventListener('mousemove', handleMouseMove);

function keyDownHandler(e) {
    if (e.key === "ArrowRight") rightPressed = true;
    else if (e.key === "ArrowLeft") leftPressed = true;
}

function keyUpHandler(e) {
    if (e.key === "ArrowRight") rightPressed = false;
    else if (e.key === "ArrowLeft") leftPressed = false;
}

function handleTouchStart(e) {
    isTouching = true;
    handleTouch(e.touches[0]);
}

function handleTouchMove(e) {
    if (!isTouching) return;
    e.preventDefault();
    handleTouch(e.touches[0]);
}

function handleTouchEnd() {
    isTouching = false;
}

function handleTouch(touch) {
    const rect = canvas.getBoundingClientRect();
    touchX = (touch.clientX - rect.left) * (canvas.width / rect.width) / scale;
    updatePaddlePosition();
}

function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    touchX = (e.clientX - rect.left) * (canvas.width / rect.width) / scale;
    updatePaddlePosition();
}

function updatePaddlePosition() {
    paddleX = touchX - paddleWidth/2;
    paddleX = Math.max(0, Math.min(paddleX, canvas.width/scale - paddleWidth));
}

function calculateDeflectionAngle(ballX, paddleX, paddleWidth) {
    const relativeIntersectX = (ballX - (paddleX + paddleWidth / 2)) / (paddleWidth / 2);
    const maxAngle = Math.PI / 3;
    return relativeIntersectX * maxAngle;
}

function updateBallVelocity(angle) {
    dx = ballSpeed * Math.sin(angle);
    dy = -ballSpeed * Math.cos(angle);
}

function checkGameClear() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            if (bricks[c][r].status === 1) return false;
        }
    }
    gameCleared = true;
    clearSound.play();
    return true;
}

function collisionDetection() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            let b = bricks[c][r];
            if (b.status === 1 && x > b.x && x < b.x + brickWidth && y > b.y && y < b.y + brickHeight) {
                dy = -dy;
                b.status = 0;
                bounceSound.play();
                checkGameClear();
            }
        }
    }

    obstacles.forEach(obstacle => {
        if (x > obstacle.x && x < obstacle.x + obstacle.width && y > obstacle.y && y < obstacle.y + obstacle.height) {
            dy = -dy;
            bounceSound.play();
        }
    });
}

function drawBall() {
    ctx.beginPath();
    ctx.arc(x, y, ballRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#0095DD";
    ctx.fill();
    ctx.closePath();
}

function drawPaddle() {
    ctx.beginPath();
    ctx.rect(paddleX, canvas.height/scale - paddleHeight, paddleWidth, paddleHeight);
    ctx.fillStyle = "#0095DD";
    ctx.fill();
    ctx.closePath();
}

function drawBricks() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            if (bricks[c][r].status === 1) {
                let brickX = c * (brickWidth + brickPadding) + brickOffsetLeft;
                let brickY = r * (brickHeight + brickPadding) + brickOffsetTop;
                bricks[c][r].x = brickX;
                bricks[c][r].y = brickY;
                ctx.beginPath();
                ctx.rect(brickX, brickY, brickWidth, brickHeight);
                ctx.fillStyle = "#0095DD";
                ctx.fill();
                ctx.closePath();
            }
        }
    }
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.beginPath();
        ctx.rect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        ctx.fillStyle = "#FF0000";
        ctx.fill();
        ctx.closePath();
    });
}

function draw() {
    if (!backgroundImage.complete) {
        requestAnimationFrame(draw);
        return;
    }

    ctx.clearRect(0, 0, canvas.width/scale, canvas.height/scale);

    if (!gameCleared) {
        ctx.drawImage(backgroundImage, 0, 0, canvas.width/scale, canvas.height/scale);
        drawBricks();
        drawObstacles();
        drawBall();
        drawPaddle();
        collisionDetection();

        // 壁衝突判定
        if (x + dx > canvas.width/scale - ballRadius || x + dx < ballRadius) {
            dx = -dx;
            bounceSound.play();
        }
        if (y + dy < ballRadius) {
            dy = -dy;
            bounceSound.play();
        } else if (y + dy > canvas.height/scale - ballRadius) {
            if (x > paddleX && x < paddleX + paddleWidth) {
                const angle = calculateDeflectionAngle(x, paddleX, paddleWidth);
                updateBallVelocity(angle);
                bounceSound.play();
            } else {
                gameOverSound.play();
                setTimeout(() => document.location.reload(), 1000);
            }
        }

        // キーボード操作
        if (rightPressed) paddleX = Math.min(paddleX + 7, canvas.width/scale - paddleWidth);
        if (leftPressed) paddleX = Math.max(paddleX - 7, 0);

        x += dx;
        y += dy;
    } else if (clearImage.complete) {
        ctx.drawImage(clearImage, 0, 0, canvas.width/scale, canvas.height/scale);
    }

    requestAnimationFrame(draw);
}

draw();