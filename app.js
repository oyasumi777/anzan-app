// ===== 設定 =====
const TOTAL_QUESTIONS = 60;      // 模試の問題数
const PRACTICE_QUESTIONS = 20;   // 練習の問題数
const MITORI_QUESTIONS = 10;     // 見取り算の問題数
const MITORI_NUMBER_COUNT = 10;  // 見取り算の1問でたす数の個数
const MITORI_DIGITS = 4;         // 見取り算でたす数の桁数（1000〜9999）
const TIME_LIMIT_SECONDS = 180;  // 制限時間（3分 = 180秒）
const MAX_ANSWER_LENGTH = 8;     // 入力できる答えの最大の桁数
const RECORDS_KEY = "anzan-records"; // 記録を保存するときの名前（localStorage のキー）
const HISTORY_LIMIT = 10;        // 「最近の記録」に表示する件数
const PRESS_FLASH_MS = 100;      // ボタンを押したとき、暗くしておく時間（0.1秒）

// ===== アプリの状態（今どうなっているか）を覚えておく変数 =====
let mode = "multiplication"; // 今のモード。"multiplication"（かけ算）、"division"（わり算）、"mitori"（見取り算）
let examType = "mock";       // テストの種類。"mock"（模試）か "practice"（練習）
let practiceDigitTotal = 7;  // 練習（かけ算・わり算）の桁数の合計。6 か 7
let questions = [];     // 問題と、自分の答えを入れておく配列（模試は60問、練習は20問）
let currentIndex = 0;   // 今の問題の番号（0 から数える。1問目は 0）
let typedAnswer = "";   // 数字パッドで入力中の答え（文字列）
let startTime = 0;      // テストを始めた時刻
let timerId = null;     // タイマーを止めるときに使う番号
let isRunning = false;  // テスト中なら true

// ===== HTML の部品を取り出しておく =====
const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");
const multiplicationButton = document.getElementById("multiplication-button");
const divisionButton = document.getElementById("division-button");
const practiceMultiplicationButton = document.getElementById("practice-multiplication-button");
const practice6MultiplicationButton = document.getElementById("practice6-multiplication-button");
const practice6DivisionButton = document.getElementById("practice6-division-button");
const practiceDivisionButton = document.getElementById("practice-division-button");
const practiceMitoriButton = document.getElementById("practice-mitori-button");
const retryButton = document.getElementById("retry-button");
const homeButton = document.getElementById("home-button");
const exitButton = document.getElementById("exit-button");
const multiplicationBestText = document.getElementById("multiplication-best");
const divisionBestText = document.getElementById("division-best");
// 練習の自己ベストを表示する場所
const practice6MultiplicationBestText = document.getElementById("practice6-multiplication-best");
const practice6DivisionBestText = document.getElementById("practice6-division-best");
const practiceMultiplicationBestText = document.getElementById("practice-multiplication-best");
const practiceDivisionBestText = document.getElementById("practice-division-best");
const practiceMitoriBestText = document.getElementById("practice-mitori-best");
const historyArea = document.getElementById("history");
const historyBody = document.getElementById("history-body");
const progressText = document.getElementById("progress");
const questionText = document.getElementById("question");
const nextQuestionText = document.getElementById("next-question");
const mitoriQuestion = document.getElementById("mitori-question"); // 見取り算の表
const mitoriBody = document.getElementById("mitori-body");         // 見取り算の表の中身
const answerDisplay = document.getElementById("answer-display");
const submitButton = document.getElementById("submit-button");
const prevButton = document.getElementById("prev-button"); // 模試で1つ前の問題に戻るボタン
const keypad = document.querySelector(".keypad");
const keyButtons = document.querySelectorAll(".key"); // 数字パッドのボタンを全部
const scoreText = document.getElementById("score");
const timeUsedText = document.getElementById("time-used");
const resultBody = document.getElementById("result-body");

// ===== 小さな便利関数 =====

// min 以上 max 以下のランダムな整数を返す
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 指定した桁数のランダムな数を返す（例：3桁なら 100〜999）
function getRandomNumberWithDigits(digits) {
  const min = 10 ** (digits - 1); // ** は「〜乗」。10 ** 2 = 100
  const max = 10 ** digits - 1;
  return getRandomInt(min, max);
}

// 数にカンマを付ける（例：3458 → "3,458"）
function formatNumber(number) {
  return number.toLocaleString("en-US");
}

// 秒を「分:秒」の形にする（例：135 → "2:15"）
function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60; // % は「割ったあまり」
  return minutes + ":" + String(seconds).padStart(2, "0");
}

// 練習の時間は「95秒」のように、秒だけで表す（時間制限がないので、秒のほうが比べやすい）
function formatSeconds(totalSeconds) {
  return totalSeconds + "秒";
}

// 問題を「3,458 × 48」や「7,998 ÷ 43」の形の文字にする
// 見取り算は「1,234 + 5,678 + …」のように、10個の数を + でつなぐ
function formatQuestion(question) {
  if (mode === "mitori") {
    // map は、配列の1つ1つを変えた新しい配列を作る。join は、配列を間に文字をはさんで1つの文字にする
    return question.numbers.map(formatNumber).join(" + ");
  }
  // 条件 ? A : B は「条件が正しければ A、ちがえば B」という意味
  const symbol = mode === "division" ? " ÷ " : " × ";
  return formatNumber(question.firstNumber) + symbol + formatNumber(question.secondNumber);
}

// 3つの画面のうち、1つだけを表示する
function showScreen(screen) {
  startScreen.hidden = true;
  quizScreen.hidden = true;
  resultScreen.hidden = true;
  screen.hidden = false;

  // スタート画面に戻るたびに、自己ベストと最近の記録を新しくする
  if (screen === startScreen) {
    showBestRecords();
    showHistory();
  }

  // 問題画面のときだけ、ページをスクロールさせない
  if (screen === quizScreen) {
    document.body.classList.add("exam-mode");
  } else {
    document.body.classList.remove("exam-mode");
  }
  window.scrollTo(0, 0); // ページのいちばん上を表示する
}

// ===== 問題を作る =====

// 問題の番号に合わせて、2つの数の桁数を決める（見本のプリントと同じ作り方）
function chooseDigits(index) {
  if (index < 20) {
    // 1〜20問目：桁数の合計が5（3桁×2桁 か 2桁×3桁）
    return Math.random() < 0.5 ? [3, 2] : [2, 3];
  }
  if (index < 40) {
    // 21〜40問目：桁数の合計が6
    return chooseSixDigits();
  }
  // 41〜60問目：桁数の合計が7
  return chooseHardestDigits();
}

// 桁数の合計が6。模試の21〜40問目と、6けたの練習で使う
// ほとんどは 3桁×3桁。5問に1問くらい 4桁×2桁 か 2桁×4桁
function chooseSixDigits() {
  if (Math.random() < 0.8) {
    return [3, 3];
  }
  return Math.random() < 0.5 ? [4, 2] : [2, 4];
}

// 桁数の合計が7（4桁×3桁 か 3桁×4桁）。模試の41〜60問目と、7けたの練習で使う
function chooseHardestDigits() {
  return Math.random() < 0.5 ? [4, 3] : [3, 4];
}

// 今のモードとテストの種類に合わせて、問題数を返す
function getQuestionCount() {
  if (mode === "mitori") {
    return MITORI_QUESTIONS;
  }
  return examType === "practice" ? PRACTICE_QUESTIONS : TOTAL_QUESTIONS;
}

// 今のテストの種類に合わせて、index 番目（0から数える）の問題の桁数を決める
function chooseDigitsForExam(index) {
  if (examType === "practice") {
    // 練習は全問同じ難しさ。6けたの練習なら合計6、7けたの練習なら合計7
    return practiceDigitTotal === 6 ? chooseSixDigits() : chooseHardestDigits();
  }
  return chooseDigits(index);
}

// かけ算の問題をまとめて作って、配列にして返す
function createMultiplicationQuestions() {
  const list = [];
  for (let i = 0; i < getQuestionCount(); i++) {
    const digits = chooseDigitsForExam(i);
    const firstNumber = getRandomNumberWithDigits(digits[0]);
    const secondNumber = getRandomNumberWithDigits(digits[1]);
    // 1問ぶんの情報を1つのオブジェクト（名前付きの値のまとまり）にする
    list.push({
      firstNumber: firstNumber,
      secondNumber: secondNumber,
      correctAnswer: firstNumber * secondNumber,
      userAnswer: null // まだ答えていないので null（「何もない」という意味）
    });
  }
  return list;
}

// わり算の問題をまとめて作って、配列にして返す
// 必ず割り切れるように、「割る数」と「答え」を先に決めて、割られる数を逆算する
function createDivisionQuestions() {
  const list = [];
  for (let i = 0; i < getQuestionCount(); i++) {
    const digits = chooseDigitsForExam(i);
    const divisor = getRandomNumberWithDigits(digits[0]);  // 割る数
    const quotient = getRandomNumberWithDigits(digits[1]); // 答え（商）
    list.push({
      firstNumber: divisor * quotient, // 割られる数（例：43 × 186 = 7,998）
      secondNumber: divisor,
      correctAnswer: quotient,
      userAnswer: null
    });
  }
  return list;
}

// 見取り算の問題をまとめて作って、配列にして返す
// 1問は、4桁の数（1000〜9999）を10個たす問題
function createMitoriQuestions() {
  const list = [];
  for (let i = 0; i < getQuestionCount(); i++) {
    const numbers = [];
    let sum = 0;
    for (let j = 0; j < MITORI_NUMBER_COUNT; j++) {
      const number = getRandomNumberWithDigits(MITORI_DIGITS);
      numbers.push(number);
      sum = sum + number;
    }
    list.push({
      numbers: numbers,     // たす10個の数
      correctAnswer: sum,   // 10個の合計
      userAnswer: null
    });
  }
  return list;
}

// ===== 記録の保存 =====

// 保存してある記録を、配列にして返す（まだ1つもなければ空の配列）
function loadRecords() {
  // try の中でエラーが起きたら、アプリを止めずに catch の中へ進む
  try {
    const savedText = localStorage.getItem(RECORDS_KEY);
    if (savedText === null) {
      return [];
    }
    return JSON.parse(savedText); // 文字列を、元の配列に戻す
  } catch (error) {
    console.error("記録を読み込めませんでした", error);
    return [];
  }
}

// テスト1回分の記録を、今までの記録の後ろに足して保存する
function saveRecord(correctCount, usedSeconds) {
  const records = loadRecords();
  records.push({
    date: new Date().toISOString(), // 終わった日時（世界標準時の文字列）
    mode: mode,                     // "multiplication" か "division"
    examType: examType,             // "mock"（模試）か "practice"（練習）
    digitTotal: getRecordDigitTotal(), // 練習（かけ算・わり算）の桁数の合計（6 か 7）。それ以外は null
    correctCount: correctCount,     // 正解した数
    usedSeconds: usedSeconds        // かかった時間（秒）
  });

  // 保存できなくても、結果の画面は出せるようにする
  try {
    // localStorage には文字列しか入らないので、配列を文字列に変えてから保存する
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch (error) {
    console.error("記録を保存できませんでした", error);
  }
}

// 記録に残す「桁数の合計」を返す。かけ算・わり算の練習だけ 6 か 7、ほかは null
function getRecordDigitTotal() {
  if (examType === "practice" && mode !== "mitori") {
    return practiceDigitTotal;
  }
  return null;
}

// 記録が練習なら true を返す
// 前に保存した記録には examType がないので、"practice" でなければ模試として扱う
function isPracticeRecord(record) {
  return record.examType === "practice";
}

// ===== 自己ベスト =====

// 記録 a が記録 b より良ければ true を返す
function isBetterRecord(a, b) {
  if (a.correctCount !== b.correctCount) {
    return a.correctCount > b.correctCount; // 正解した数が多い方が良い
  }
  return a.usedSeconds < b.usedSeconds; // 同じ数なら、時間が短い方が良い
}

// 記録の「桁数の合計」を返す。前の練習の記録には digitTotal がないが、
// そのころの練習（かけ算・わり算）は7けただけだったので 7 として扱う
function getDigitTotalOfRecord(record) {
  if (isPracticeRecord(record) && record.mode !== "mitori") {
    return record.digitTotal || 7;
  }
  return null;
}

// 指定したモード・テストの種類の自己ベストを返す（記録がなければ null）
// selectedType は "mock"（模試）か "practice"（練習）。digitTotal は練習の桁数（6 か 7。見取り算と模試は null）
function findBestRecord(selectedMode, selectedType = "mock", digitTotal = null) {
  const wantPractice = selectedType === "practice";
  // filter は、条件に合うものだけを取り出して、新しい配列を作る
  // 模試と練習は別々に比べる。練習は桁数（6けた・7けた）も同じものだけで比べる
  const modeRecords = loadRecords().filter(function (record) {
    return record.mode === selectedMode
      && isPracticeRecord(record) === wantPractice
      && getDigitTotalOfRecord(record) === digitTotal;
  });

  // 1つずつ見て、今までの1位より良ければ入れ替える
  let best = null;
  for (let i = 0; i < modeRecords.length; i++) {
    if (best === null || isBetterRecord(modeRecords[i], best)) {
      best = modeRecords[i];
    }
  }
  return best;
}

// 自己ベストを、表示する文字にする（模試は「2:31」、練習は「95秒」の形で時間を出す）
function formatBestRecord(best) {
  if (best === null) {
    return "まだ記録がありません";
  }
  const timeText = isPracticeRecord(best) ? formatSeconds(best.usedSeconds) : formatTime(best.usedSeconds);
  return "自己ベスト " + best.correctCount + "問（" + timeText + "）";
}

// スタート画面に、かけ算とわり算の自己ベストを表示する
function showBestRecords() {
  multiplicationBestText.textContent = formatBestRecord(findBestRecord("multiplication"));
  divisionBestText.textContent = formatBestRecord(findBestRecord("division"));
  // 練習の自己ベスト（点数と秒数）
  practice6MultiplicationBestText.textContent = formatBestRecord(findBestRecord("multiplication", "practice", 6));
  practice6DivisionBestText.textContent = formatBestRecord(findBestRecord("division", "practice", 6));
  practiceMultiplicationBestText.textContent = formatBestRecord(findBestRecord("multiplication", "practice", 7));
  practiceDivisionBestText.textContent = formatBestRecord(findBestRecord("division", "practice", 7));
  practiceMitoriBestText.textContent = formatBestRecord(findBestRecord("mitori", "practice", null));
}

// ===== 最近の記録 =====

// モードの名前を、日本語にして返す（例："mitori" → "見取り算"）
function getModeName(selectedMode) {
  if (selectedMode === "division") {
    return "わり算";
  }
  if (selectedMode === "mitori") {
    return "見取り算";
  }
  return "かけ算";
}

// 保存した日時を「12/20 13:05」の形にする（使っている機器の時刻に直す）
function formatDate(isoText) {
  const date = new Date(isoText);
  const month = date.getMonth() + 1; // 月は 0 から数えるので 1 を足す
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0"); // 5分 → "05"
  return month + "/" + date.getDate() + " " + hours + ":" + minutes;
}

// スタート画面に、最近の記録を新しい順に表示する
function showHistory() {
  // slice(-10) で後ろの10件（新しい10件）を切り出し、reverse で新しい順にする
  const recentRecords = loadRecords().slice(-HISTORY_LIMIT).reverse();

  // 記録が1つもなければ、見出しと表を隠す
  historyArea.hidden = recentRecords.length === 0;

  // 前の表を消してから、新しく作る
  historyBody.innerHTML = "";
  for (let i = 0; i < recentRecords.length; i++) {
    const record = recentRecords[i];
    const row = document.createElement("tr");
    addCell(row, formatDate(record.date));
    // 「かけ算 模試」「わり算 練習」のように、計算の種類とテストの種類を並べる
    const modeName = getModeName(record.mode);
    let typeName = isPracticeRecord(record) ? "練習" : "模試";
    // かけ算・わり算の練習は、桁数も付ける（「かけ算 練習6けた」）
    // 前の記録に digitTotal がないときは 7 として扱う（getDigitTotalOfRecord の中で決めている）
    if (getDigitTotalOfRecord(record) !== null) {
      typeName = typeName + getDigitTotalOfRecord(record) + "けた";
    }
    addCell(row, modeName + " " + typeName);
    addCell(row, record.correctCount + "問");
    // 練習は「95秒」、模試は「2:31」の形で時間を出す
    addCell(row, isPracticeRecord(record) ? formatSeconds(record.usedSeconds) : formatTime(record.usedSeconds));
    historyBody.appendChild(row);
  }
}

// ===== テストの流れ =====

// 選んだモードとテストの種類を覚えてから、テストを始める
// digitTotal は練習の桁数の合計（6 か 7）。書かなければ 7 になる
function startExamWithMode(selectedMode, selectedType, digitTotal = 7) {
  mode = selectedMode;
  examType = selectedType;
  practiceDigitTotal = digitTotal;
  startExam();
}

// 今のモードで、テストを最初から始める
function startExam() {
  if (mode === "division") {
    questions = createDivisionQuestions();
  } else if (mode === "mitori") {
    questions = createMitoriQuestions();
  } else {
    questions = createMultiplicationQuestions();
  }
  currentIndex = 0;
  startTime = Date.now(); // 今の時刻（ミリ秒）を覚えておく

  // 見取り算のときは、縦に並べる表を出して、1行の問題と「次：」の問題を隠す
  const isMitori = mode === "mitori";
  mitoriQuestion.hidden = !isMitori;
  questionText.hidden = isMitori;
  nextQuestionText.hidden = isMitori;
  // classList.toggle は、2つめが true ならクラスを付け、false なら外す（上下の割合を変えるため）
  quizScreen.classList.toggle("mitori-mode", isMitori);
  isRunning = true;

  showScreen(quizScreen);
  showQuestion();

  // 模試のときだけ、0.5秒ごとに制限時間が来ていないか調べる（残り時間は表示しない）
  // 練習は時間制限がないので、タイマーは使わない
  if (examType === "mock") {
    timerId = setInterval(checkTimeLimit, 500);
  }
}

// 始めてから何秒たったかを返す
function getElapsedSeconds() {
  return Math.floor((Date.now() - startTime) / 1000);
}

// 制限時間が来たら、テストを終わる
function checkTimeLimit() {
  if (getElapsedSeconds() >= TIME_LIMIT_SECONDS) {
    finishExam();
  }
}

// 今の問題と、次の問題を表示する
function showQuestion() {
  progressText.textContent = (currentIndex + 1) + " / " + questions.length;

  if (mode === "mitori") {
    showMitoriNumbers(questions[currentIndex]);
  } else {
    questionText.textContent = formatQuestion(questions[currentIndex]) + " =";

    // 次の問題があれば、小さく表示する（最後の問題なら空にする）
    const nextIndex = currentIndex + 1;
    if (nextIndex < questions.length) {
      nextQuestionText.textContent = "次：" + formatQuestion(questions[nextIndex]);
    } else {
      nextQuestionText.textContent = "";
    }
  }

  // 前に答えたことがある問題なら、その答えを入力欄に出しておく（戻るボタンで戻ってきたとき用）
  // まだ答えていない問題（userAnswer が null）なら、空にする
  const savedAnswer = questions[currentIndex].userAnswer;
  typedAnswer = savedAnswer === null ? "" : String(savedAnswer);
  updateAnswerDisplay();
  updatePrevButton();
}

// 戻るボタンを使えるのは、模試のかけ算・わり算のときだけ
function canGoBack() {
  return examType === "mock" && mode !== "mitori";
}

// 戻るボタンの表示を、今の状態に合わせる
function updatePrevButton() {
  // classList.toggle(名前, 条件) は、条件が true ならクラスを付け、false なら外す
  keypad.classList.toggle("with-prev", canGoBack());
  // 1問目では戻る先がないので、押せないようにする
  prevButton.disabled = currentIndex === 0;
}

// 戻るボタン：1つ前の問題に戻る。前に入れた答えが入力欄に出るので、直してから回答を押す
function goToPreviousQuestion() {
  if (!isRunning || !canGoBack() || currentIndex === 0) {
    return;
  }
  // 今の問題で入力しかけていた数字があれば、消えないように覚えておく
  if (typedAnswer !== "") {
    questions[currentIndex].userAnswer = Number(typedAnswer);
  }
  currentIndex = currentIndex - 1;
  showQuestion();
}

// 見取り算の10個の数を、左に番号を付けて、縦に並べて表示する
function showMitoriNumbers(question) {
  mitoriBody.innerHTML = ""; // 前の問題の表を消す
  for (let i = 0; i < question.numbers.length; i++) {
    const row = document.createElement("tr");
    const indexCell = addCell(row, i + 1);                           // 左：1〜10の番号
    indexCell.className = "mitori-index";
    const numberCell = addCell(row, formatNumber(question.numbers[i])); // 右：たす数
    numberCell.className = "mitori-number";
    mitoriBody.appendChild(row);
  }
}

// 入力中の答えを表示する（カンマ付き）
function updateAnswerDisplay() {
  if (typedAnswer === "") {
    answerDisplay.textContent = "";
  } else {
    answerDisplay.textContent = formatNumber(Number(typedAnswer));
  }
}

// 数字パッドのキーが押されたとき
function pressKey(key) {
  // テスト中でないときは何もしない
  if (!isRunning) {
    return;
  }

  if (key === "clear") {
    typedAnswer = ""; // 全部消す
  } else if (key === "back") {
    typedAnswer = typedAnswer.slice(0, -1); // 最後の1文字を消す
  } else if (typedAnswer.length < MAX_ANSWER_LENGTH) {
    // 数字を後ろに足す。ただし先頭の 0 は付けない
    if (!(typedAnswer === "" && key === "0")) {
      typedAnswer = typedAnswer + key;
    }
  }
  updateAnswerDisplay();
}

// 答えを記録して、次の問題へ進む（○×は、全部終わってから結果画面でまとめて出す）
function submitAnswer() {
  // テスト中でないとき、何も入力されていないときは何もしない
  if (!isRunning || typedAnswer === "") {
    return;
  }

  questions[currentIndex].userAnswer = Number(typedAnswer);
  currentIndex = currentIndex + 1;

  // ぜんぶ答えたら終わり
  if (currentIndex >= questions.length) {
    finishExam();
    return;
  }
  showQuestion();
}

// やめるボタン：確認してから、スタート画面に戻る（結果は出さない）
function exitExam() {
  // confirm は「OK」と「キャンセル」を選ぶ小さな画面を出す。OK なら true
  if (!confirm("テストをやめますか？")) {
    return;
  }
  isRunning = false;
  clearInterval(timerId); // タイマーを止める
  showScreen(startScreen);
}

// テストを終わって、結果を一度だけ表示する
function finishExam() {
  isRunning = false;
  clearInterval(timerId); // タイマーを止める

  // 模試は制限時間より長くならないようにする。練習はかかった時間をそのまま使う
  let usedSeconds = getElapsedSeconds();
  if (examType === "mock") {
    usedSeconds = Math.min(usedSeconds, TIME_LIMIT_SECONDS);
  }
  let correctCount = 0;

  // 前回の結果の表を消してから、新しく作る
  resultBody.innerHTML = "";

  for (let i = 0; i < questions.length; i++) {
    const question = questions[i];
    const isCorrect = question.userAnswer === question.correctAnswer;
    if (isCorrect) {
      correctCount = correctCount + 1;
    }

    // 表の1行（tr）を作り、マス（td）を5つ入れる
    const row = document.createElement("tr");
    addCell(row, i + 1);
    const questionCell = addCell(row, formatQuestion(question));
    // 見取り算の問題は10個の数があって長いので、小さい文字にする
    if (mode === "mitori") {
      questionCell.className = "mitori-numbers";
    }
    // 答えていない問題は「—」と表示する
    addCell(row, question.userAnswer === null ? "—" : formatNumber(question.userAnswer));
    addCell(row, formatNumber(question.correctAnswer));
    const markCell = addCell(row, isCorrect ? "○" : "×");
    markCell.className = isCorrect ? "correct" : "wrong";

    resultBody.appendChild(row);
  }

  scoreText.textContent = questions.length + " 問中 " + correctCount + " 問 せいかい！";
  if (currentIndex >= questions.length) {
    // 練習は「95秒」、模試は「2:31」の形で時間を出す
    const timeText = examType === "practice" ? formatSeconds(usedSeconds) : formatTime(usedSeconds);
    timeUsedText.textContent = "かかった時間 " + timeText;
  } else {
    timeUsedText.textContent = "時間切れ（" + currentIndex + " 問まで答えました）";
  }

  saveRecord(correctCount, usedSeconds);
  showScreen(resultScreen);
}

// 表の行に、文字の入ったマスを1つ足す
function addCell(row, text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  row.appendChild(cell);
  return cell;
}

// ===== ボタンを押したときに動く関数を登録する =====
// 模試のボタン
multiplicationButton.addEventListener("click", function () {
  startExamWithMode("multiplication", "mock");
});
divisionButton.addEventListener("click", function () {
  startExamWithMode("division", "mock");
});
// 練習のボタン（6けた）
practice6MultiplicationButton.addEventListener("click", function () {
  startExamWithMode("multiplication", "practice", 6);
});
practice6DivisionButton.addEventListener("click", function () {
  startExamWithMode("division", "practice", 6);
});
// 練習のボタン（7けた）
practiceMultiplicationButton.addEventListener("click", function () {
  startExamWithMode("multiplication", "practice", 7);
});
practiceDivisionButton.addEventListener("click", function () {
  startExamWithMode("division", "practice", 7);
});
practiceMitoriButton.addEventListener("click", function () {
  startExamWithMode("mitori", "practice");
});
retryButton.addEventListener("click", startExam); // 直前と同じモード・同じ種類でもう一度
homeButton.addEventListener("click", function () {
  showScreen(startScreen); // 最初の画面に戻って、モードを選び直せるようにする
});
exitButton.addEventListener("click", exitExam); // やめるボタンは、うっかり押さないように click のまま

// 数字パッドと回答ボタン用：指が触れた瞬間に反応するように登録する
// ・pointerdown は「指（やマウス）が画面に触れた瞬間」に起きる。
//   click は「指が離れたあと」にブラウザが判断して起きるので、すばやく続けて押すと遅れたり抜けたりする
// ・click でも登録しておくのは、キーボードで押されたとき（Tab で選んで Space など）のため
function addFastPressListener(button, action) {
  let flashTimerId = null; // このボタンを暗くしている時間を数えるタイマーの番号

  // 押したボタンを0.1秒だけ暗くして、押した感じが分かるようにする
  function flash() {
    clearTimeout(flashTimerId); // 続けて押したときは、前のタイマーを止めてから数え直す
    button.classList.add("pressed");
    flashTimerId = setTimeout(function () {
      button.classList.remove("pressed");
    }, PRESS_FLASH_MS);
  }

  button.addEventListener("pointerdown", function (event) {
    // preventDefault は「ブラウザがふだんする動き」を止める。
    // ここでは、ボタンにフォーカスが移ったり、文字が選ばれたりするのを止める
    event.preventDefault();
    flash();
    action();
  });

  button.addEventListener("click", function (event) {
    // event.detail は「何回続けて押されたか」。キーボードで押されたときだけ 0 になる。
    // 指やマウスで押したときは、もう pointerdown で入力したので、ここでは何もしない（二重に入力しないため）
    if (event.detail === 0) {
      flash();
      action();
    }
  });
}

addFastPressListener(submitButton, submitAnswer);
addFastPressListener(prevButton, goToPreviousQuestion);

// 数字パッドのボタン1つ1つに、押されたときの動きを登録する
keyButtons.forEach(function (button) {
  addFastPressListener(button, function () {
    pressKey(button.dataset.key); // dataset.key で data-key の値を取り出す
  });
});

// 問題画面では、ダブルタップでの拡大と、指でなぞったときのスクロールを止める
// （すばやく同じ数字を2回押したときに、ダブルタップと間違われて画面が動かないようにする）
quizScreen.addEventListener("dblclick", function (event) {
  event.preventDefault();
});
// passive: false は「この関数の中で preventDefault をすることがある」とブラウザに伝える設定。
// これがないと、ブラウザによっては touchmove の preventDefault が無視される
quizScreen.addEventListener("touchmove", function (event) {
  event.preventDefault();
}, { passive: false });

// パソコンで試すとき用：キーボードの数字・Backspace・Enter でも入力できる
document.addEventListener("keydown", function (event) {
  if (!isRunning) {
    return;
  }
  if (event.key >= "0" && event.key <= "9") {
    pressKey(event.key);
  } else if (event.key === "Backspace") {
    pressKey("back");
  } else if (event.key === "Enter") {
    event.preventDefault(); // 最後に押したボタンが Enter で押されないようにする
    submitAnswer();
  }
});

// ページを開いたときに、自己ベストと最近の記録を表示する
showBestRecords();
showHistory();
