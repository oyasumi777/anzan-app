// ===== 設定 =====
const TOTAL_QUESTIONS = 10; // 問題数

// ===== アプリの状態（今どうなっているか）を覚えておく変数 =====
let questionNumber = 0; // 今が何問目か
let correctCount = 0;   // 正解した数
let firstNumber = 0;    // かけられる数（2けた）
let secondNumber = 0;   // かける数（1けた）

// ===== HTML の部品を取り出しておく =====
const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");
const startButton = document.getElementById("start-button");
const retryButton = document.getElementById("retry-button");
const progressText = document.getElementById("progress");
const questionText = document.getElementById("question");
const answerForm = document.getElementById("answer-form");
const answerInput = document.getElementById("answer-input");
const answerButton = document.getElementById("answer-button");
const feedbackText = document.getElementById("feedback");
const scoreText = document.getElementById("score");

// min 以上 max 以下のランダムな整数を返す
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 3つの画面のうち、1つだけを表示する
function showScreen(screen) {
  startScreen.hidden = true;
  quizScreen.hidden = true;
  resultScreen.hidden = true;
  screen.hidden = false;
}

// ゲームを最初から始める
function startQuiz() {
  questionNumber = 0;
  correctCount = 0;
  showScreen(quizScreen);
  showNextQuestion();
}

// 次の問題を出す
function showNextQuestion() {
  questionNumber = questionNumber + 1;

  // 10問終わったら結果画面へ
  if (questionNumber > TOTAL_QUESTIONS) {
    showResult();
    return;
  }

  // 2けた（10〜99）× 1けた（2〜9）の問題を作る
  firstNumber = getRandomInt(10, 99);
  secondNumber = getRandomInt(2, 9);

  progressText.textContent = questionNumber + " / " + TOTAL_QUESTIONS + " 問目";
  questionText.textContent = firstNumber + " × " + secondNumber + " =";

  // 入力欄と○×表示をリセットする
  answerInput.value = "";
  feedbackText.textContent = "";
  feedbackText.className = "";
  answerInput.disabled = false;
  answerButton.disabled = false;
  answerInput.focus();
}

// 答え合わせをする
function checkAnswer(event) {
  // フォームを送信するとページが再読み込みされるので、それを止める
  event.preventDefault();

  // 何も入力されていなければ何もしない
  if (answerInput.value === "") {
    return;
  }

  const userAnswer = Number(answerInput.value);
  const correctAnswer = firstNumber * secondNumber;

  if (userAnswer === correctAnswer) {
    correctCount = correctCount + 1;
    feedbackText.textContent = "○ せいかい！";
    feedbackText.className = "correct";
  } else {
    feedbackText.textContent = "× ざんねん… 答えは " + correctAnswer;
    feedbackText.className = "wrong";
  }

  // ○×を見ている間に、もう一度押せないようにする
  answerInput.disabled = true;
  answerButton.disabled = true;

  // 1.5秒後に次の問題へ
  setTimeout(showNextQuestion, 1500);
}

// 結果を表示する
function showResult() {
  scoreText.textContent = TOTAL_QUESTIONS + " 問中 " + correctCount + " 問 せいかい！";
  showScreen(resultScreen);
}

// ===== ボタンを押したときに動く関数を登録する =====
startButton.addEventListener("click", startQuiz);
retryButton.addEventListener("click", startQuiz);
answerForm.addEventListener("submit", checkAnswer);
