// Projects that combine parts. Same format as the lessons, a bit less hand-holding.
export const PROJECTS = [
{ id: 'night-light', level: 'Easy', title: 'Night light', make: 'A lamp that gets brighter as the room gets darker.', needs: ['photoresistor', 'fade'],
  parts: [{ type: 'ldr', id: 'ldr', pins: { S: 'A0' } }, { type: 'led', id: 'led', pins: { A: 9 }, color: 'white' }],
  plan: ['Read the light level.', 'Turn it round with map(): low light becomes a high number.', 'constrain() keeps the result between 0 and 255, because map() can go past the ends.'],
  cpp: { name: 'Chaining values', text: 'Each line takes the result of the one before: reading, then brightness, then limits, then output. Most sensor projects have this shape.' },
  code: `const int LIGHT = A0;
const int LAMP = 9;

void setup() {
  Serial.begin(9600);
  pinMode(LAMP, OUTPUT);
}

void loop() {
  int light = analogRead(LIGHT);

  int brightness = map(light, 150, 700, 255, 0);
  brightness = constrain(brightness, 0, 255);
  analogWrite(LAMP, brightness);

  Serial.print(light);
  Serial.print(" -> ");
  Serial.println(brightness);
  delay(50);
}`,
  walk: [['map(light, 150, 700, 255, 0)', '150 is dark and gives 255. 700 is bright and gives 0. Use the numbers you see in your own room.'], ['constrain(brightness, 0, 255)', 'In total darkness map() would return more than 255. This cuts it off.']],
  go: 'Press Run and pull the Light slider down.', next: ['Smooth it: move a quarter of the way to the new value each time, so it never jumps.', 'Add the relay and switch a battery lamp when it is properly dark.'] },

{ id: 'reaction-game', level: 'Easy', title: 'Reaction game', make: 'Wait for the light, press fast, read your time.', needs: ['button', 'active-buzzer', 'flame'],
  parts: [{ type: 'button', id: 'btn', pins: { A: 2 } }, { type: 'led', id: 'led', pins: { A: 13 }, color: 'red' }, { type: 'buzzer', id: 'buz', pins: { P: 8 } }],
  plan: ['Wait a random time so nobody can guess.', 'If the button is pressed during the wait, that is a false start.', 'Light on, note the time. Button pressed, note the time again. The difference is your score.'],
  cpp: { name: 'random() and seeding', text: 'random(2000, 5000) picks a number from 2000 up to 4999. The Uno always starts with the same sequence, so randomSeed() gives it a different start. An analog pin with nothing attached picks up noise, which is perfect for that.' },
  code: `const int BUTTON = 2;
const int LED = 13;
const int BUZZER = 8;

int best = 9999;

void setup() {
  Serial.begin(9600);
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  randomSeed(analogRead(A5));        // noise from an empty pin
}

bool pressed() {
  return digitalRead(BUTTON) == LOW;
}

void loop() {
  Serial.println("Get ready...");
  unsigned long wait = random(2000, 5000);
  unsigned long start = millis();

  while (millis() - start < wait) {
    if (pressed()) {
      Serial.println("Too early!");
      digitalWrite(BUZZER, HIGH);
      delay(400);
      digitalWrite(BUZZER, LOW);
      delay(1000);
      return;                        // start again
    }
  }

  digitalWrite(LED, HIGH);
  unsigned long go = millis();
  while (!pressed()) { }             // wait right here
  int score = millis() - go;
  digitalWrite(LED, LOW);

  Serial.print(score);
  Serial.println(" ms");
  if (score < best) {
    best = score;
    Serial.println("New best!");
  }
  delay(2000);
}`,
  walk: [['bool pressed()', 'A tiny function, but now the rest of the code reads like English.'], ['while (!pressed()) { }', 'An empty loop on purpose: stay here until the button goes down.'], ['return;', 'Ends this round, and loop() starts a new one.']],
  go: 'Press Run, open Serial and press the button when the light comes on.', next: ['Two buttons, two players. Who is faster?', 'Show the score on the LCD.'] },

{ id: 'parking-sensor', level: 'Easy', title: 'Parking sensor', make: 'Beeps that get faster as you get closer.', needs: ['distance', 'active-buzzer', 'traffic-light'],
  parts: [{ type: 'led', id: 'green', pins: { A: 5 }, color: 'green' }, { type: 'led', id: 'yellow', pins: { A: 6 }, color: 'yellow' }, { type: 'led', id: 'red', pins: { A: 7 }, color: 'red' }, { type: 'buzzer', id: 'buz', pins: { P: 8 } }, { type: 'sonar', id: 'us', pins: { TRIG: 9, ECHO: 10 }, set: { cm: 60 } }],
  plan: ['Measure the distance.', 'Pick a light: green for far, yellow for near, red for very near.', 'The pause between beeps is the distance times 6 milliseconds. Closer means shorter.'],
  cpp: { name: 'Setting outputs from conditions', text: 'digitalWrite(RED, cm < 20) needs no if at all. The comparison is already true or false, and that is what digitalWrite wants.' },
  code: `const int GREEN = 5;
const int YELLOW = 6;
const int RED = 7;
const int BUZZER = 8;
const int TRIG = 9;
const int ECHO = 10;

void setup() {
  pinMode(GREEN, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(RED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

int readDistance() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long time = pulseIn(ECHO, HIGH, 30000);
  if (time == 0) return 400;         // nothing there: treat as far
  return time * 0.0343 / 2;
}

void loop() {
  int cm = readDistance();

  digitalWrite(GREEN, cm >= 50);
  digitalWrite(YELLOW, cm >= 20 && cm < 50);
  digitalWrite(RED, cm < 20);

  if (cm < 8) {
    digitalWrite(BUZZER, HIGH);      // stop! one long tone
    delay(50);
  } else if (cm < 100) {
    digitalWrite(BUZZER, HIGH);
    delay(40);
    digitalWrite(BUZZER, LOW);
    delay(cm * 6);
  } else {
    digitalWrite(BUZZER, LOW);
    delay(50);
  }
}`,
  walk: [['if (time == 0) return 400;', 'No echo means nothing is near, so we pretend it is 4 metres away.'], ['digitalWrite(YELLOW, cm >= 20 && cm < 50);', 'True when both parts are true.'], ['delay(cm * 6);', '80 cm waits about half a second. 10 cm waits 60 ms.']],
  go: 'Press Run, turn your sound on and move the Distance slider.', next: ['Put it on a cardboard car.', 'Show the distance on the 4-digit display.'] },

{ id: 'weather-station', level: 'Easy', title: 'Weather station', make: 'Temperature and humidity on a screen, with the highest of the day.', needs: ['dht11', 'lcd'],
  parts: [{ type: 'dht11', id: 'dht', pins: { S: 2 } }, { type: 'lcd', id: 'lcd' }],
  plan: ['Read the sensor every two seconds.', 'Print to fixed places on the screen, and add spaces at the end to wipe old letters.', 'Remember the highest value so far.'],
  cpp: { name: 'Custom characters', text: 'The LCD has no degree sign on the keyboard, but it has room for eight characters you draw yourself. Each is eight rows of five dots, so an array of eight bytes.' },
  code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
DHT dht(2, DHT11);

byte degree[8] = {
  0b00110,
  0b01001,
  0b01001,
  0b00110,
  0b00000,
  0b00000,
  0b00000,
  0b00000
};
int highest = -100;

void setup() {
  dht.begin();
  lcd.init();
  lcd.backlight();
  lcd.createChar(1, degree);
  lcd.print("Starting...");
}

void loop() {
  delay(2000);
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();

  lcd.setCursor(0, 0);
  if (isnan(temp) || isnan(hum)) {
    lcd.print("Sensor error    ");
    return;
  }
  highest = max(highest, (int)temp);

  lcd.print("Now ");
  lcd.print((int)temp);
  lcd.write(1);
  lcd.print("C  ");
  lcd.print((int)hum);
  lcd.print("%   ");

  lcd.setCursor(0, 1);
  lcd.print("Highest ");
  lcd.print(highest);
  lcd.write(1);
  lcd.print("C   ");
}`,
  walk: [['lcd.createChar(1, degree);', 'Stores the drawing in slot 1.'], ['lcd.write(1);', 'Shows the character from slot 1.'], ['(int)temp', 'A cast: turns the float into a whole number by cutting off the decimals.']],
  go: 'Press Run and move the two sliders. The first reading takes two seconds.', next: ['Add a button that resets the highest value.', 'Add the lowest value too, and swap between them every five seconds.'] },

{ id: 'tank-monitor', level: 'Medium', title: 'Water tank monitor', make: 'Shows how full the tank is and runs a small pump by itself.', needs: ['water', 'lcd', 'relay', 'active-buzzer'],
  parts: [{ type: 'buzzer', id: 'buz', pins: { P: 8 } }, { type: 'water', id: 'wa', pins: { S: 'A0' }, set: { lvl: 60 } }, { type: 'relay', id: 'rel', pins: { S: 7 } }, { type: 'lcd', id: 'lcd' }],
  plan: ['Turn the sensor reading into a percentage.', 'Pump on below 25 percent, off above 80 percent. In between, leave it as it is.', 'Draw a bar on the bottom line and beep when it is nearly empty.'],
  cpp: { name: 'Two limits instead of one', text: 'With a single limit, water that wobbles around it would switch the pump on and off every second. Two limits with a gap in between fix that. The name is hysteresis, and your fridge works the same way.' },
  code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

const int WATER = A0;
const int PUMP = 7;
const int BUZZER = 8;

LiquidCrystal_I2C lcd(0x27, 16, 2);
bool pumpOn = false;

void setup() {
  pinMode(PUMP, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  lcd.init();
  lcd.backlight();
}

void loop() {
  int reading = analogRead(WATER);
  int percent = map(reading, 0, 700, 0, 100);
  percent = constrain(percent, 0, 100);

  if (percent < 25) pumpOn = true;
  if (percent > 80) pumpOn = false;
  digitalWrite(PUMP, pumpOn);

  lcd.setCursor(0, 0);
  lcd.print("Tank ");
  lcd.print(percent);
  lcd.print("%  ");
  lcd.print(pumpOn ? "PUMP " : "     ");

  lcd.setCursor(0, 1);
  int blocks = percent * 16 / 100;
  for (int i = 0; i < 16; i++) {
    if (i < blocks) lcd.write(255);      // a full block
    else lcd.print("-");
  }

  if (percent < 10) {
    digitalWrite(BUZZER, HIGH);
    delay(100);
    digitalWrite(BUZZER, LOW);
  }
  delay(300);
}`,
  walk: [['if (percent < 25) pumpOn = true;', 'Between 25 and 80 neither line does anything, so the pump keeps doing what it was doing.'], ['pumpOn ? "PUMP " : "     "', 'A short if: when pumpOn is true take the first, otherwise the second.'], ['percent * 16 / 100', 'Multiply first, then divide. The other way round whole-number division would give 0.']],
  go: 'Press Run and slowly change the Water slider. Watch when the relay clicks.', next: ['Use the distance sensor above the water instead. It never touches the water, so it lasts.', 'Only a small 5V or 12V pump with its own supply belongs on this relay.'] },

{ id: 'keypad-safe', level: 'Medium', title: 'Keypad safe', make: 'A lock that opens for the right code and locks you out after three wrong ones.', needs: ['keypad', 'servo', 'lcd', 'active-buzzer'],
  parts: [{ type: 'buzzer', id: 'buz', pins: { P: 11 } }, { type: 'servo', id: 'sv', pins: { S: 10 } }, { type: 'lcd', id: 'lcd' }, { type: 'keypad', id: 'pad' }],
  plan: ['Collect keys until four have been typed, and show stars.', 'Right code: the servo turns, waits five seconds, and locks again.', 'Three wrong codes: nothing works for ten seconds.'],
  cpp: { name: 'Splitting work into functions', text: 'loop() only handles keys. unlock(), wrong() and showPrompt() each do one job. When something misbehaves you know which function to look at.' },
  code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Keypad.h>
#include <Servo.h>

const int BUZZER = 11;
const int SERVO_PIN = 10;
const int LOCKED = 10;               // servo angles
const int UNLOCKED = 100;

const byte ROWS = 4;
const byte COLS = 4;
char keys[ROWS][COLS] = {
  {'1', '2', '3', 'A'},
  {'4', '5', '6', 'B'},
  {'7', '8', '9', 'C'},
  {'*', '0', '#', 'D'}
};
byte rowPins[ROWS] = {9, 8, 7, 6};
byte colPins[COLS] = {5, 4, 3, 2};
Keypad pad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo lock;

const String CODE = "1957";
String typed = "";
int mistakes = 0;

void beep(int ms) {
  digitalWrite(BUZZER, HIGH);
  delay(ms);
  digitalWrite(BUZZER, LOW);
}

void showPrompt() {
  typed = "";
  lcd.clear();
  lcd.print("Enter code:");
  lcd.setCursor(0, 1);
}

void setup() {
  pinMode(BUZZER, OUTPUT);
  lcd.init();
  lcd.backlight();
  lock.attach(SERVO_PIN);
  lock.write(LOCKED);
  showPrompt();
}

void unlock() {
  mistakes = 0;
  lcd.clear();
  lcd.print("Open");
  lock.write(UNLOCKED);
  beep(300);
  delay(5000);
  lock.write(LOCKED);
}

void wrong() {
  mistakes++;
  lcd.clear();
  lcd.print("Wrong code");
  for (int i = 0; i < 3; i++) {
    beep(80);
    delay(80);
  }
  if (mistakes >= 3) {
    lcd.setCursor(0, 1);
    lcd.print("Wait 10 seconds");
    delay(10000);
    mistakes = 0;
  }
  delay(800);
}

void loop() {
  char key = pad.getKey();
  if (!key) return;

  beep(20);
  if (key == '*') {
    showPrompt();
    return;
  }
  typed += key;
  lcd.print('*');

  if (typed.length() == 4) {
    if (typed == CODE) unlock();
    else wrong();
    showPrompt();
  }
}`,
  walk: [['void beep(int ms)', 'One function for every kind of beep. The parameter sets the length.'], ['if (typed.length() == 4)', 'Four keys are in, so it is time to decide.'], ["if (key == '*')", 'The star key clears a typing mistake.']],
  go: 'Press Run and type 1957 on the keypad.', next: ['Let the owner change the code by holding A.', 'Store the code in EEPROM so it survives a power cut.'] },

{ id: 'rfid-door', level: 'Medium', title: 'RFID door', make: 'Tap a card. Green and open, or red and shut.', needs: ['rfid', 'servo', 'traffic-light', 'passive-buzzer'],
  parts: [{ type: 'led', id: 'green', pins: { A: 4 }, color: 'green' }, { type: 'led', id: 'red', pins: { A: 5 }, color: 'red' }, { type: 'piezo', id: 'buz', pins: { P: 8 } }, { type: 'servo', id: 'sv', pins: { S: 6 } }, { type: 'rfid', id: 'rf' }],
  plan: ['Keep a list of allowed cards.', 'Compare the card that was tapped with every row of the list.', 'Give clear feedback: a rising tune and green, or a low buzz and red.'],
  cpp: { name: 'Searching a table', text: 'allowed[COUNT][4] holds one card per row. The outer loop walks through the cards, the inner loop through the four bytes. bool same starts as true and is spoiled by the first byte that differs.' },
  code: `#include <SPI.h>
#include <MFRC522.h>
#include <Servo.h>

const int GREEN = 4;
const int RED = 5;
const int BUZZER = 8;
const int SERVO_PIN = 6;

MFRC522 reader(10, 9);
Servo door;

const int COUNT = 1;
byte allowed[COUNT][4] = {
  {0x43, 0x8A, 0x1F, 0x2C}           // the white card
};

void setup() {
  Serial.begin(9600);
  pinMode(GREEN, OUTPUT);
  pinMode(RED, OUTPUT);
  SPI.begin();
  reader.PCD_Init();
  door.attach(SERVO_PIN);
  door.write(0);
  Serial.println("Ready");
}

bool isAllowed() {
  for (int card = 0; card < COUNT; card++) {
    bool same = true;
    for (int i = 0; i < 4; i++) {
      if (reader.uid.uidByte[i] != allowed[card][i]) same = false;
    }
    if (same) return true;
  }
  return false;
}

void letIn() {
  digitalWrite(GREEN, HIGH);
  tone(BUZZER, 880, 120);
  delay(140);
  tone(BUZZER, 1320, 200);
  door.write(90);
  delay(3000);
  door.write(0);
  digitalWrite(GREEN, LOW);
}

void refuse() {
  digitalWrite(RED, HIGH);
  tone(BUZZER, 160, 600);
  delay(1000);
  digitalWrite(RED, LOW);
}

void loop() {
  if (!reader.PICC_IsNewCardPresent()) return;
  if (!reader.PICC_ReadCardSerial()) return;

  if (isAllowed()) {
    Serial.println("Allowed");
    letIn();
  } else {
    Serial.println("Refused");
    refuse();
  }
  reader.PICC_HaltA();
}`,
  walk: [['byte allowed[COUNT][4]', 'To add a card, raise COUNT to 2 and add a row.'], ['if (same) return true;', 'Found a match, so stop searching.'], ['tone(BUZZER, 880, 120);', 'The third number is a time in milliseconds. The tone stops by itself.']],
  go: 'Press Run, then tap the white card and the blue tag in turn.', next: ['Add the clock and print who came and when.', 'Add a master card that teaches it new cards.'] },

{ id: 'remote-lamp', level: 'Medium', title: 'Remote control lamp', make: 'Pick colours and brightness from your chair.', needs: ['ir-remote', 'rgb'],
  parts: [{ type: 'irrecv', id: 'ir', pins: { OUT: 2 } }, { type: 'rgb', id: 'rgb', pins: { R: 9, G: 6, B: 5 } }],
  plan: ['Keys 1 to 6 choose a colour from a table.', '+ and - change the brightness.', 'The power key switches it off and on, and it remembers the colour.'],
  cpp: { name: 'struct of your own', text: 'struct Color { byte r; byte g; byte b; }; makes a new type with three parts. An array of them is a palette, and colors[2].g is the green part of the third colour.' },
  code: `#include <IRremote.hpp>

const int RECEIVER = 2;
const int RED = 9;
const int GREEN = 6;
const int BLUE = 5;

struct Color {
  byte r;
  byte g;
  byte b;
};

const Color colors[] = {
  {255, 255, 255},   // 1 white
  {255, 0, 0},       // 2 red
  {255, 140, 0},     // 3 orange
  {0, 255, 0},       // 4 green
  {0, 80, 255},      // 5 blue
  {160, 0, 255}      // 6 purple
};

int chosen = 0;
int brightness = 100;     // percent
bool isOn = true;

void setup() {
  Serial.begin(9600);
  pinMode(RED, OUTPUT);
  pinMode(GREEN, OUTPUT);
  pinMode(BLUE, OUTPUT);
  IrReceiver.begin(RECEIVER);
}

void showColor() {
  int level = isOn ? brightness : 0;
  analogWrite(RED, colors[chosen].r * (long)level / 100);
  analogWrite(GREEN, colors[chosen].g * (long)level / 100);
  analogWrite(BLUE, colors[chosen].b * (long)level / 100);
}

void loop() {
  if (IrReceiver.decode()) {
    int key = IrReceiver.decodedIRData.command;
    Serial.println(key, HEX);

    switch (key) {
      case 0x0C: chosen = 0; break;
      case 0x18: chosen = 1; break;
      case 0x5E: chosen = 2; break;
      case 0x08: chosen = 3; break;
      case 0x1C: chosen = 4; break;
      case 0x5A: chosen = 5; break;
      case 0x15: brightness = min(100, brightness + 20); break;
      case 0x07: brightness = max(20, brightness - 20); break;
      case 0x45: isOn = !isOn; break;
    }
    IrReceiver.resume();
  }
  showColor();
  delay(20);
}`,
  walk: [['struct Color {', 'Do not forget the ; after the closing bracket.'], ['colors[chosen].r * (long)level / 100', '255 * 100 is 25500, which still fits in an int, but long keeps you safe if you raise the numbers.'], ['case 0x45: isOn = !isOn; break;', 'The key at the top left of the remote.']],
  go: 'Press Run and use keys 1 to 6, + and - on the remote.', next: ['Make key 0 start a slow rainbow.', 'Switch a second lamp with the relay.'] },

{ id: 'desk-clock', level: 'Medium', title: 'Desk clock', make: 'Date, time and room temperature on one screen.', needs: ['clock', 'lcd', 'lm35'],
  parts: [{ type: 'lm35', id: 'lm', pins: { OUT: 'A0' } }, { type: 'rtc', id: 'rtc' }, { type: 'lcd', id: 'lcd' }],
  plan: ['Set the clock once, if it was never set.', 'Build each line of text with snprintf, then print it in one go.', 'Refresh a few times a second without clearing, so nothing flickers.'],
  cpp: { name: 'Text from a template', text: 'snprintf(line, 17, "%02d:%02d", h, m) fills in the blanks in order. On the Uno it cannot do decimals, so split the temperature into whole degrees and tenths.' },
  code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Ds1302.h>

const int SENSOR = A0;

LiquidCrystal_I2C lcd(0x27, 16, 2);
Ds1302 rtc(5, 7, 6);                 // RST, CLK, DAT

const char* days[] = {"", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"};

void setup() {
  lcd.init();
  lcd.backlight();
  rtc.init();
  if (rtc.isHalted()) {
    Ds1302::DateTime start = {26, 12, 29, 14, 30, 0, Ds1302::DOW_TUE};
    rtc.setDateTime(&start);
  }
}

int tenthsOfDegree() {
  long total = 0;
  for (int i = 0; i < 20; i++) total += analogRead(SENSOR);
  return total * 5000 / 1023 / 20;   // 1 mV is a tenth of a degree
}

void loop() {
  Ds1302::DateTime now;
  rtc.getDateTime(&now);
  int t = tenthsOfDegree();
  char line[17];

  snprintf(line, sizeof(line), "%s %02d/%02d/20%02d", days[now.dow], now.day, now.month, now.year);
  lcd.setCursor(0, 0);
  lcd.print(line);

  snprintf(line, sizeof(line), "%02d:%02d:%02d  %d.%dC", now.hour, now.minute, now.second, t / 10, t % 10);
  lcd.setCursor(0, 1);
  lcd.print(line);
  delay(250);
}`,
  walk: [['const char* days[]', 'An array of texts. Position 0 is empty because the module counts Monday as 1.'], ['total * 5000 / 1023 / 20', 'Average reading in millivolts. The LM35 gives 10 mV per degree, so 1 mV is a tenth.'], ['t / 10, t % 10', '294 becomes 29 and 4, printed as 29.4.']],
  go: 'Press Run and watch the seconds. Move the Temperature slider.', next: ['Add an alarm time and the passive buzzer.', 'Dim the backlight at night with lcd.noBacklight().'] },

{ id: 'fire-alarm', level: 'Medium', title: 'Fire alarm', make: 'A siren, a light and a relay that cuts the power.', needs: ['flame', 'passive-buzzer', 'relay', 'button'],
  parts: [{ type: 'flame', id: 'fl', pins: { S: 'A0' } }, { type: 'led', id: 'led', pins: { A: 13 }, color: 'red' }, { type: 'piezo', id: 'buz', pins: { P: 8 } }, { type: 'button', id: 'btn', pins: { A: 2 } }, { type: 'relay', id: 'rel', pins: { S: 7 } }],
  plan: ['Fire must be seen five times in a row, so a flash of sunlight does not count.', 'Once triggered, the alarm stays on even if the flame disappears.', 'Only the button resets it.'],
  cpp: { name: 'Latching a state', text: 'bool alarm goes true in one place and false in one other place. In between, nothing can clear it. Real alarms work like this, because the sensor may be the first thing to burn.' },
  code: `const int FLAME = A0;
const int BUTTON = 2;
const int POWER = 7;                 // relay
const int BUZZER = 8;
const int LED = 13;
const int LIMIT = 300;

bool alarm = false;
int seen = 0;

void setup() {
  Serial.begin(9600);
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(POWER, OUTPUT);
  pinMode(LED, OUTPUT);
  digitalWrite(POWER, HIGH);         // power on while all is well
}

void loop() {
  int heat = analogRead(FLAME);

  if (heat > LIMIT) seen++;
  else seen = 0;

  if (seen >= 5 && !alarm) {
    alarm = true;
    digitalWrite(POWER, LOW);
    Serial.println("FIRE! Power cut.");
  }

  if (alarm) {
    // siren: the pitch follows the clock
    int wave = millis() % 1000;
    tone(BUZZER, 600 + wave);
    digitalWrite(LED, wave < 500);

    if (digitalRead(BUTTON) == LOW && heat < LIMIT) {
      alarm = false;
      noTone(BUZZER);
      digitalWrite(LED, LOW);
      digitalWrite(POWER, HIGH);
      Serial.println("Reset");
    }
  }
  delay(20);
}`,
  walk: [['if (heat > LIMIT) seen++;', 'Counts readings in a row. One normal reading sets it back to 0.'], ['int wave = millis() % 1000;', 'Runs from 0 to 999 and starts over every second. Used for both pitch and blinking.'], ['digitalRead(BUTTON) == LOW && heat < LIMIT', 'You cannot reset it while it still sees fire.']],
  go: 'Press Run, turn sound on and raise the Flame slider. Lower it, then press the button.', next: ['Add the LM35 and also trigger above 60 degrees.', 'This is a class project. Keep a real smoke alarm at home.'] },

{ id: 'crossing', level: 'Medium', title: 'Pedestrian crossing', make: 'Traffic lights that wait for someone to press the button.', needs: ['traffic-light', 'button', 'active-buzzer', 'flame'],
  parts: [{ type: 'led', id: 'red', pins: { A: 13 }, color: 'red' }, { type: 'led', id: 'yellow', pins: { A: 12 }, color: 'yellow' }, { type: 'led', id: 'green', pins: { A: 11 }, color: 'green' }, { type: 'buzzer', id: 'buz', pins: { P: 8 } }, { type: 'button', id: 'btn', pins: { A: 2 } }],
  plan: ['The light is always in one of three states: cars go, slowing down, people walk.', 'Each state knows what ends it: a button, or some time.', 'No delay() anywhere, so a press is never missed.'],
  cpp: { name: 'enum and state machines', text: 'enum State { CARS, SLOWING, WALK }; makes three named values. One variable holds the current state, and a switch decides what to do in it. Lifts, washing machines and games are built this way.' },
  code: `const int RED = 13;
const int YELLOW = 12;
const int GREEN = 11;
const int BUZZER = 8;
const int BUTTON = 2;

enum State { CARS, SLOWING, WALK };
State state = CARS;
unsigned long since = 0;             // when this state began
bool waiting = false;                // did someone press?

void lights(bool r, bool y, bool g) {
  digitalWrite(RED, r);
  digitalWrite(YELLOW, y);
  digitalWrite(GREEN, g);
}

void change(int next) {
  state = (State)next;
  since = millis();
}

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
}

void loop() {
  unsigned long passed = millis() - since;
  if (digitalRead(BUTTON) == LOW) waiting = true;

  switch (state) {
    case CARS:
      lights(false, false, true);
      if (waiting && passed > 3000) change(SLOWING);
      break;

    case SLOWING:
      lights(false, true, false);
      if (passed > 2000) change(WALK);
      break;

    case WALK:
      lights(true, false, false);
      digitalWrite(BUZZER, passed % 400 < 60);    // tick, tick, tick
      if (passed > 6000) {
        digitalWrite(BUZZER, LOW);
        waiting = false;
        change(CARS);
      }
      break;
  }
}`,
  walk: [['enum State { CARS, SLOWING, WALK };', 'Behind the scenes these are 0, 1 and 2. You never need to know.'], ['void change(int next)', 'Every change also resets the timer. Doing both in one place means you cannot forget one.'], ['if (waiting && passed > 3000)', 'Cars always get at least three seconds, even if you press at once.']],
  go: 'Press Run, then press the button.', next: ['Flash the red light during the last two seconds of walking.', 'Add a second set of lights for the people.'] },

{ id: 'snake', level: 'Hard', title: 'Snake', make: 'The classic game on 64 dots, steered with the joystick.', needs: ['dot-matrix', 'joystick', 'passive-buzzer', 'clock'],
  parts: [{ type: 'piezo', id: 'buz', pins: { P: 8 } }, { type: 'matrix', id: 'mx' }, { type: 'joystick', id: 'joy' }],
  plan: ['The snake is an array of points. Point 0 is the head.', 'To move, copy every point into the one behind it, then push the head forward.', 'Hit food: grow by one. Hit yourself: game over. Walls wrap round to the other side.'],
  cpp: { name: 'Everything at once', text: 'Structs, arrays, nested loops, functions, millis() and random() in one sketch. If you can follow this one, you can read most Arduino code on the internet.' },
  code: `#include <LedControl.h>

LedControl matrix(12, 11, 10, 1);
const int BUZZER = 8;

struct Point {
  int x;
  int y;
};

Point snake[64];
int length = 3;
int dx = 1;
int dy = 0;
Point food;
unsigned long lastMove = 0;
int pace = 350;                      // ms per step

bool onSnake(int x, int y) {
  for (int i = 0; i < length; i++) {
    if (snake[i].x == x && snake[i].y == y) return true;
  }
  return false;
}

void placeFood() {
  do {
    food.x = random(8);
    food.y = random(8);
  } while (onSnake(food.x, food.y));
}

void restart() {
  length = 3;
  dx = 1;
  dy = 0;
  pace = 350;
  for (int i = 0; i < length; i++) {
    snake[i].x = 4 - i;
    snake[i].y = 4;
  }
  placeFood();
}

void setup() {
  randomSeed(analogRead(A5));
  matrix.shutdown(0, false);
  matrix.setIntensity(0, 6);
  restart();
}

void readStick() {
  int x = analogRead(A0);
  int y = analogRead(A1);
  if (x < 300 && dx == 0)      { dx = -1; dy = 0; }
  else if (x > 720 && dx == 0) { dx = 1;  dy = 0; }
  else if (y < 300 && dy == 0) { dx = 0;  dy = -1; }
  else if (y > 720 && dy == 0) { dx = 0;  dy = 1; }
}

void draw() {
  matrix.clearDisplay(0);
  for (int i = 0; i < length; i++) {
    matrix.setLed(0, snake[i].y, snake[i].x, true);
  }
  matrix.setLed(0, food.y, food.x, true);
}

void gameOver() {
  for (int f = 600; f > 100; f -= 50) {
    tone(BUZZER, f, 60);
    delay(60);
  }
  for (int row = 0; row < 8; row++) {
    matrix.setRow(0, row, 0b11111111);
    delay(60);
  }
  delay(600);
  restart();
}

void move() {
  int newX = (snake[0].x + dx + 8) % 8;    // wrap round the edge
  int newY = (snake[0].y + dy + 8) % 8;

  if (onSnake(newX, newY)) {
    gameOver();
    return;
  }

  bool ate = (newX == food.x && newY == food.y);
  if (ate && length < 64) length++;

  for (int i = length - 1; i > 0; i--) {
    snake[i] = snake[i - 1];
  }
  snake[0].x = newX;
  snake[0].y = newY;

  if (ate) {
    tone(BUZZER, 900, 60);
    pace = max(120, pace - 10);
    placeFood();
  }
}

void loop() {
  readStick();
  if (millis() - lastMove >= (unsigned long)pace) {
    lastMove = millis();
    move();
    draw();
  }
}`,
  walk: [['Point snake[64];', '64 dots, so the snake can never be longer than that.'], ['if (x < 300 && dx == 0)', 'You can only turn left when moving up or down. Otherwise the snake would run into its own neck.'], ['(snake[0].x + dx + 8) % 8', '7 + 1 becomes 0, and 0 - 1 becomes 7.'], ['snake[i] = snake[i - 1];', 'A whole struct can be copied with a single =.']],
  go: 'Press Run and steer with the stick. On a phone, use the pad under the 3D view.', next: ['Blink the food so you can tell it from the snake.', 'Show the score with the 4-digit display.'] },
];
