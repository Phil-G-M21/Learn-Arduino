// One lesson per part. To edit a lesson, change the text or the code below. The bench, the wiring
// steps and the simulator build themselves from `parts`.
//   sol: list of [find, replace] applied to `code`; it is the answer to the challenge.
//   P.hold(name, condition) is true once the condition has held for half a second.
//   check: optional, runs while the sketch runs; return true when the challenge is met.
export const LESSONS = [
{ id: 'blink', part: 'led', title: 'Blink an LED', make: 'One light that turns on and off every second.',
  parts: [{ type: 'led', id: 'led', pins: { A: 13 }, color: 'red' }],
  what: ['An LED is a light that only lets current through one way. The long leg is plus (the anode). The short leg is minus (the cathode).', 'It has almost no resistance of its own, so it will happily pull more current than it or your Uno can survive. The 220 ohm resistor holds the current down to a safe level. Every LED needs one.'],
  how: 'A pin on the Uno can be HIGH (5 volts) or LOW (0 volts). When pin 13 is HIGH, current flows out of the pin, through the resistor and the LED, and back to GND. The LED lights. When the pin is LOW nothing flows.',
  cpp: { name: 'Statements and functions', text: 'A sketch is a list of instructions. Each instruction is a statement and ends with a semicolon. Statements live inside functions, between { and }. Every sketch has two: setup() runs once when the board gets power, and loop() runs again and again forever.' },
  code: `void setup() {
  pinMode(13, OUTPUT);      // pin 13 will send power out
}

void loop() {
  digitalWrite(13, HIGH);   // LED on
  delay(1000);              // wait 1000 milliseconds (1 second)
  digitalWrite(13, LOW);    // LED off
  delay(1000);
}`,
  walk: [['void setup()', 'Runs once at the start. This is where you say what each pin is for.'], ['pinMode(13, OUTPUT)', 'OUTPUT means the pin sends power out. Forget this line and the LED barely glows.'], ['digitalWrite(13, HIGH)', 'HIGH puts 5 volts on the pin. LOW puts 0 volts on it.'], ['delay(1000)', 'Stops the whole program for that many milliseconds. 1000 is one second.'], ['void loop()', 'When it reaches the last line it jumps back to the first. That is why the LED keeps blinking.']],
  challenge: { text: 'Make it blink five times faster.', hint: 'Only the numbers inside delay() need to change.', sol: [['delay(1000);              // wait 1000 milliseconds (1 second)', 'delay(200);               // wait 200 milliseconds'], ['delay(1000);\n}', 'delay(200);\n}']], check: P => P.s.led.rises >= 6 && P.R.t / P.s.led.rises < 450000 },
  quiz: { q: 'What happens if you delete the second delay(1000)?', a: ['The LED looks like it is always on', 'The LED never turns on', 'The sketch will not upload'], ok: 0, why: 'The LED turns off, but loop() restarts right away and turns it on again. The off time is a few millionths of a second, far too short to see.' },
  trouble: [['The LED stays dark', 'It is probably in backwards. Pull it out, turn it round and try again. A backwards LED does not break.'], ['The small light on the Uno blinks but yours does not', 'Your code is fine and the wiring is not. Check that the resistor and the long leg share the same column.']] },

{ id: 'traffic-light', part: 'led', title: 'Traffic light', make: 'Red, yellow and green taking turns, like at a junction.',
  parts: [{ type: 'led', id: 'red', pins: { A: 13 }, color: 'red' }, { type: 'led', id: 'yellow', pins: { A: 12 }, color: 'yellow' }, { type: 'led', id: 'green', pins: { A: 11 }, color: 'green' }],
  what: ['Same LED as before, three times. Each one has its own pin and its own resistor. They share GND through the blue rail, which is what the long rails on a breadboard are for.'],
  how: 'The Uno can control each pin separately. The order you write the lines in is the order the lights change.',
  cpp: { name: 'Variables and const', text: 'A variable is a named box for a value. int means it holds a whole number from -32768 to 32767. Put const in front when the value should never change. Pin numbers are perfect for that: name them once at the top, then use the name everywhere.' },
  code: `const int RED = 13;
const int YELLOW = 12;
const int GREEN = 11;

int stopTime = 3000;    // milliseconds
int goTime = 3000;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
}

void loop() {
  digitalWrite(RED, HIGH);
  delay(stopTime);
  digitalWrite(RED, LOW);

  digitalWrite(GREEN, HIGH);
  delay(goTime);
  digitalWrite(GREEN, LOW);

  digitalWrite(YELLOW, HIGH);
  delay(1000);
  digitalWrite(YELLOW, LOW);
}`,
  walk: [['const int RED = 13;', 'From now on RED means 13. If you move the wire to another pin, you change this one line.'], ['int stopTime = 3000;', 'A normal variable. No const, so the program may change it while it runs.'], ['delay(stopTime);', 'The Uno looks inside the box called stopTime and waits that long.']],
  challenge: { text: 'In many countries red and yellow light up together just before green. Add that.', hint: 'Turn YELLOW on while RED is still on, wait a second, then turn both off.', sol: [['delay(stopTime);\n  digitalWrite(RED, LOW);', 'delay(stopTime);\n  digitalWrite(YELLOW, HIGH);   // red and yellow together\n  delay(1000);\n  digitalWrite(RED, LOW);\n  digitalWrite(YELLOW, LOW);']], check: P => P.on('red') && P.on('yellow') },
  quiz: { q: 'What is the point of const?', a: ['The sketch refuses to compile if something tries to change the value', 'It makes the pin faster', 'It saves the value when power is off'], ok: 0, why: 'const protects you from yourself. If you write RED = 5 by accident, you get an error instead of a mystery.' },
  trouble: [['Two lights come on together', 'Two LEDs are sharing a breadboard column. Give each leg its own column.'], ['One colour is much dimmer', 'Some colours need more voltage than others. It is normal for green or blue to look different from red.']] },

{ id: 'button', part: 'button', title: 'Read a push button', make: 'A light that follows your finger.',
  parts: [{ type: 'button', id: 'btn', pins: { A: 2 } }, { type: 'led', id: 'led', pins: { A: 13 }, color: 'green' }],
  what: ['A push button joins two wires while you hold it and separates them when you let go. It has four legs, but the legs come in two pairs that are always joined. That is why it sits across the gap: left side is one contact, right side is the other.'],
  how: 'One side goes to GND and the other to pin 2. INPUT_PULLUP switches on a weak resistor inside the Uno that holds the pin at HIGH. Press the button and the pin is joined to GND, so it reads LOW. It feels upside down at first: pressed means LOW.',
  cpp: { name: 'if and else', text: 'if checks a condition in round brackets. When it is true the first block runs, otherwise the else block runs. To compare, use two equals signs: ==. One equals sign stores a value, two ask a question. Mixing them up is the most common bug in C++.' },
  code: `const int BUTTON = 2;
const int LED = 13;

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);   // HIGH until the button is pressed
  pinMode(LED, OUTPUT);
}

void loop() {
  int state = digitalRead(BUTTON);

  if (state == LOW) {              // LOW means pressed
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
}`,
  walk: [['INPUT_PULLUP', 'Makes the pin listen, and gives it a resting value of HIGH. With plain INPUT the pin would float and read random values.'], ['int state = digitalRead(BUTTON);', 'digitalRead gives back HIGH or LOW. We keep the answer in a variable called state.'], ['if (state == LOW)', 'Asks: is the button pressed right now?'], ['} else {', 'Runs only when the condition was false.']],
  go: 'Press Run, then hold the button in the 3D view or the Press control under it.',
  challenge: { text: 'Flip it: light on by itself, off while you press.', hint: 'You can swap two words, or change the comparison to !=, which means "not equal".', sol: [['if (state == LOW) {              // LOW means pressed', 'if (state != LOW) {              // != means "not equal"']], check: P => (P.m.a ||= !P.s.btn.s.down && P.on('led')) && (P.m.b ||= P.s.btn.s.down && !P.on('led')) && P.m.a },
  quiz: { q: 'With INPUT_PULLUP and the button wired to GND, what does digitalRead give while you press?', a: ['LOW', 'HIGH', 'A random value'], ok: 0, why: 'Pressing joins the pin straight to GND, which beats the weak pull-up resistor.' },
  trouble: [['The LED is always on', 'The button is probably turned 90 degrees, so its joined legs connect pin 2 to GND all the time. Rotate it a quarter turn.'], ['It flickers without pressing', 'You used INPUT instead of INPUT_PULLUP, or the wire to pin 2 is loose.']] },

{ id: 'fade', part: 'led', title: 'Fade an LED', make: 'A light that breathes in and out.',
  parts: [{ type: 'led', id: 'led', pins: { A: 9 }, color: 'blue' }],
  what: ['Pins can only be fully on or fully off. To get half brightness the Uno switches the pin on and off about 490 times a second. Your eye only sees the average. This trick is called PWM.'],
  how: 'Only the pins with a ~ mark can do it: 3, 5, 6, 9, 10 and 11. analogWrite(pin, value) takes 0 (off) to 255 (full).',
  cpp: { name: 'for loops', text: 'A for loop repeats a block and counts for you. It has three parts, split by semicolons: where to start, how long to keep going, and what to do after each round. for (int i = 0; i < 5; i++) runs five times, with i going 0, 1, 2, 3, 4.' },
  code: `const int LED = 9;     // must be a ~ pin

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  for (int level = 0; level <= 255; level++) {   // getting brighter
    analogWrite(LED, level);
    delay(6);
  }
  for (int level = 255; level >= 0; level--) {   // getting dimmer
    analogWrite(LED, level);
    delay(6);
  }
}`,
  walk: [['for (int level = 0; level <= 255; level++)', 'Start at 0. Keep going while level is 255 or less. Add 1 after each round.'], ['analogWrite(LED, level);', '0 is off, 128 is about half, 255 is full.'], ['level--', 'level++ adds one. level-- takes one away.']],
  challenge: { text: 'Make it fade up slowly but drop to dark almost at once, like a heartbeat.', hint: 'The delay inside each loop sets its speed. You can also step by more than 1 with level -= 15.', sol: [['for (int level = 255; level >= 0; level--) {   // getting dimmer\n    analogWrite(LED, level);\n    delay(6);', 'for (int level = 255; level >= 0; level -= 15) {   // drops fast\n    analogWrite(LED, level);\n    delay(6);']] },
  quiz: { q: 'How many times does for (int i = 0; i < 10; i += 2) run?', a: ['5', '10', '9'], ok: 0, why: 'i takes the values 0, 2, 4, 6 and 8. At 10 the condition i < 10 is false, so it stops.' },
  trouble: [['It snaps on and off instead of fading', 'The LED is on a pin without a ~ mark. Move it to 3, 5, 6, 9, 10 or 11 and change LED in the code.']] },

{ id: 'rgb', part: 'rgb', title: 'RGB colour LED', make: 'Any colour you want, from three lights in one.',
  parts: [{ type: 'rgb', id: 'rgb', pins: { R: 9, G: 6, B: 5 } }],
  what: ['Inside this LED are three tiny ones: red, green and blue. They share one minus pin. Mix them and you can make almost any colour, the same way your phone screen does.', 'The kit version sits on a small board. Many of these boards already have resistors, but some do not. If yours has no tiny components on it, put a 220 ohm resistor in each colour wire.'],
  how: 'Each colour gets its own PWM pin, so each can be set from 0 to 255. Red and green together make yellow. All three make white.',
  cpp: { name: 'Writing your own functions', text: 'When you repeat the same lines, give them a name. void setColor(int r, int g, int b) creates a new command that takes three numbers. Those names in the brackets are parameters: they hold whatever you pass in when you call it.' },
  code: `const int RED = 9;
const int GREEN = 6;
const int BLUE = 5;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(GREEN, OUTPUT);
  pinMode(BLUE, OUTPUT);
}

void setColor(int r, int g, int b) {
  analogWrite(RED, r);
  analogWrite(GREEN, g);
  analogWrite(BLUE, b);
}

void loop() {
  setColor(255, 0, 0);      // red
  delay(800);
  setColor(255, 160, 0);    // gold
  delay(800);
  setColor(0, 255, 0);      // green
  delay(800);
  setColor(120, 0, 255);    // purple
  delay(800);
}`,
  walk: [['void setColor(int r, int g, int b)', 'void means it does a job but gives no answer back. r, g and b are filled in by whoever calls it.'], ['setColor(255, 160, 0);', 'Calls the function with r = 255, g = 160, b = 0. Loop is now easy to read.']],
  challenge: { text: 'Add white to the end of the sequence.', hint: 'White is all three colours at full.', sol: [['setColor(120, 0, 255);    // purple\n  delay(800);', 'setColor(120, 0, 255);    // purple\n  delay(800);\n  setColor(255, 255, 255);  // white\n  delay(800);']], check: P => P.s.rgb.vis && [0, 1, 2].every(i => P.s.rgb.vis[i] > .9) },
  quiz: { q: 'In setColor(int r, int g, int b), what are r, g and b?', a: ['Parameters, filled in each time the function is called', 'Pin numbers', 'Global variables you must create first'], ok: 0, why: 'They exist only inside the function and get new values on every call.' },
  trouble: [['Colours are inverted, 255 is off', 'You have a common anode type. Join its shared pin to 5V instead of GND and send 255 - value.'], ['Red works but blue does not', 'Check the letters printed on the board. Some print them in the order B, G, R.']] },

{ id: 'potentiometer', part: 'pot', title: 'Read a knob', make: 'A dimmer switch, with the numbers on your screen.',
  parts: [{ type: 'pot', id: 'pot', pins: { W: 'A0' } }, { type: 'led', id: 'led', pins: { A: 9 }, color: 'yellow' }],
  what: ['A potentiometer is a resistor with a slider inside. The outer legs go to 5V and GND. The middle leg picks up a voltage somewhere between them, depending on where the knob points.'],
  how: 'Pins A0 to A5 can measure voltage. analogRead turns 0 to 5 volts into a number from 0 to 1023. That is too big for analogWrite, which wants 0 to 255, so map() rescales it.',
  cpp: { name: 'Serial Monitor and return values', text: 'Some functions hand back an answer. analogRead(A0) returns a number, and you store it in a variable. To see that number, send it to your computer with Serial.println. It is the best tool you have for finding out what your program is really doing.' },
  code: `const int KNOB = A0;
const int LED = 9;

void setup() {
  Serial.begin(9600);        // open the line to the computer
  pinMode(LED, OUTPUT);
}

void loop() {
  int reading = analogRead(KNOB);                  // 0 to 1023
  int brightness = map(reading, 0, 1023, 0, 255);  // 0 to 255

  analogWrite(LED, brightness);

  Serial.print("Knob: ");
  Serial.print(reading);
  Serial.print("   LED: ");
  Serial.println(brightness);
  delay(100);
}`,
  walk: [['Serial.begin(9600);', 'Starts talking at 9600 bits per second. The Serial Monitor on your computer must be set to the same speed.'], ['analogRead(KNOB)', 'Measures the voltage on A0 and returns 0 to 1023.'], ['map(reading, 0, 1023, 0, 255)', 'Takes a number from the first range and gives the matching spot in the second.'], ['Serial.println(brightness);', 'print stays on the same line. println moves to a new line afterwards.']],
  go: 'Press Run, open Serial, then drag the knob.',
  challenge: { text: 'Make the knob work backwards: full left is bright, full right is dark.', hint: 'map() does not mind if the second range runs from high to low.', sol: [['map(reading, 0, 1023, 0, 255);  // 0 to 255', 'map(reading, 0, 1023, 255, 0);  // 255 to 0']], check: P => { const v = P.s.pot.s.v, l = P.s.led.vis?.[0]; if (P.hold('a', v < 15 && l > .75)) P.m.a = 1; if (P.hold('b', v > 85 && l < .25)) P.m.b = 1; return P.m.a && P.m.b; } },
  quiz: { q: 'The middle leg is at 2.5 volts. What does analogRead return?', a: ['About 512', 'About 128', '2.5'], ok: 0, why: '2.5 is half of 5 volts, and half of 1023 is about 512.' },
  trouble: [['The numbers jump around', 'One of the outer legs is loose, so the pin floats.'], ['Serial Monitor shows strange symbols', 'Its speed does not match. Choose 9600 baud at the bottom of the window.']] },

{ id: 'active-buzzer', part: 'buzzer', title: 'Active buzzer', make: 'A countdown that beeps, then sounds a long alarm.',
  parts: [{ type: 'buzzer', id: 'buz', pins: { P: 8 } }],
  what: ['An active buzzer has its own tone circuit inside. Give it 5 volts and it beeps. You cannot change the note, only switch it on and off.', 'Kits often have two round black buzzers. The active one is usually sealed with black plastic underneath and has a sticker on top. The passive one shows a green circuit board.'],
  how: 'It works exactly like an LED: HIGH makes noise, LOW is silence.',
  cpp: { name: 'while loops and counting', text: 'A while loop repeats as long as its condition stays true. Use it when you care about a condition more than a count. count-- takes one away each round, so the loop ends by itself when count reaches 0. Forget that line and it never ends.' },
  code: `const int BUZZER = 8;

void setup() {
  pinMode(BUZZER, OUTPUT);
}

void loop() {
  int count = 5;

  while (count > 0) {            // five short beeps
    digitalWrite(BUZZER, HIGH);
    delay(80);
    digitalWrite(BUZZER, LOW);
    delay(420);
    count--;                     // one less to go
  }

  digitalWrite(BUZZER, HIGH);    // time is up
  delay(1200);
  digitalWrite(BUZZER, LOW);
  delay(2000);
}`,
  walk: [['int count = 5;', 'Created inside loop(), so it is a fresh 5 each time round.'], ['while (count > 0)', 'Checks before every round. When count is 0 the program moves on.'], ['count--;', 'The same as count = count - 1.']],
  go: 'Press Run and turn your sound on.',
  challenge: { text: 'Make the gaps shorter as the countdown gets closer to zero.', hint: 'Use count inside the second delay, for example delay(count * 100).', sol: [['delay(420);', 'delay(count * 100);       // shorter and shorter']] },
  quiz: { q: 'What if you forget count--?', a: ['It beeps forever and never reaches the long alarm', 'It beeps once', 'It will not compile'], ok: 0, why: 'count stays 5, so the condition is always true.' },
  trouble: [['It only clicks', 'That is the passive buzzer. Use it in the next lesson.'], ['It is very quiet', 'Peel the sticker off the top.']] },

{ id: 'passive-buzzer', part: 'piezo', title: 'Play a tune', make: 'Twinkle Twinkle, from a list of notes.',
  parts: [{ type: 'piezo', id: 'buz', pins: { P: 8 } }],
  what: ['A passive buzzer is a tiny loudspeaker. It has no tone of its own, so you choose the pitch by switching it on and off quickly. 440 times a second is the note A.'],
  how: 'tone(pin, frequency) does the fast switching for you. noTone(pin) stops it. The resistor protects the pin, because many of these buzzers draw more current than a pin should give.',
  cpp: { name: 'Arrays', text: 'An array is a row of values under one name. int notes[] = {262, 294, 330}; makes three. You reach each one by its position, counting from 0: notes[0] is 262 and notes[2] is 330. notes[3] does not exist, and C++ will not warn you on a real board.' },
  code: `const int BUZZER = 8;

int notes[] = {262, 262, 392, 392, 440, 440, 392,
               349, 349, 330, 330, 294, 294, 262};
int beats[] = {1, 1, 1, 1, 1, 1, 2,
               1, 1, 1, 1, 1, 1, 2};
const int COUNT = sizeof(notes) / sizeof(notes[0]);

void setup() {
}

void loop() {
  for (int i = 0; i < COUNT; i++) {
    tone(BUZZER, notes[i]);
    delay(beats[i] * 350);
    noTone(BUZZER);          // a tiny gap between notes
    delay(40);
  }
  delay(2000);
}`,
  walk: [['int notes[]', 'Empty brackets let C++ count the values for you.'], ['sizeof(notes) / sizeof(notes[0])', 'Total size divided by the size of one item gives the number of items. Add notes and this updates itself.'], ['tone(BUZZER, notes[i]);', 'i walks from 0 to 13, so each round plays the next note.']],
  go: 'Press Run and turn your sound on.',
  challenge: { text: 'Play the tune one octave higher.', hint: 'One octave up is double the frequency.', sol: [['tone(BUZZER, notes[i]);', 'tone(BUZZER, notes[i] * 2);']], check: P => P.R.pins[8].tone?.f >= 780 },
  quiz: { q: 'An array has 14 items. What is the position of the last one?', a: ['13', '14', '15'], ok: 0, why: 'Counting starts at 0, so 14 items are numbered 0 to 13.' },
  trouble: [['One steady beep, no tune', 'You picked up the active buzzer. Swap it.'], ['Fading on pin 3 or 11 stops working', 'tone() borrows the timer those two pins need for PWM. Use 5, 6, 9 or 10 for fading.']] },

{ id: 'photoresistor', part: 'ldr', title: 'Light sensor', make: 'A label for how bright the room is.',
  parts: [{ type: 'ldr', id: 'ldr', pins: { S: 'A0' } }],
  what: ['A photoresistor changes its resistance with light. In the dark it is hundreds of thousands of ohms. In bright light it drops to a few hundred.'],
  how: 'The Uno cannot measure resistance, only voltage. So we put a fixed 10k resistor underneath and measure the point where they meet. This pair is a voltage divider. More light, less resistance on top, higher voltage at A0. You will reuse this circuit for many sensors.',
  cpp: { name: 'else if chains', text: 'When there are more than two outcomes, chain them with else if. C++ checks from the top and runs only the first block that is true, then skips the rest. That means order matters: put the most extreme case first.' },
  code: `const int LIGHT = A0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int level = analogRead(LIGHT);
  Serial.print(level);

  if (level < 100) {
    Serial.println("  dark");
  } else if (level < 400) {
    Serial.println("  dim");
  } else if (level < 800) {
    Serial.println("  normal room");
  } else {
    Serial.println("  very bright");
  }
  delay(300);
}`,
  walk: [['if (level < 100)', 'Checked first. If it is true, everything below is skipped.'], ['} else if (level < 400) {', 'We only get here when level is 100 or more, so there is no need to check that again.'], ['} else {', 'Catches everything that is left.']],
  go: 'Press Run, open Serial and move the Light slider. On the real circuit, cover the sensor with your hand.',
  challenge: { text: 'Turn on the small light on the Uno (pin 13) whenever it is dark.', hint: 'pinMode(13, OUTPUT) in setup. Then digitalWrite in the dark block, and make sure it goes off again otherwise.', sol: [['Serial.begin(9600);', 'Serial.begin(9600);\n  pinMode(13, OUTPUT);'], ['Serial.print(level);', 'Serial.print(level);\n  digitalWrite(13, level < 100);   // true counts as HIGH']], check: P => { const d = P.s.ldr.s.light; if (P.hold('a', d < 10 && P.R.level(13) > .9)) P.m.a = 1; if (P.hold('b', d > 50 && P.R.pins[13].mode === 1 && P.R.level(13) < .1)) P.m.b = 1; return P.m.a && P.m.b; } },
  quiz: { q: 'level is 50. Which lines print?', a: ['Only "dark"', '"dark" and "dim"', 'All of them except the last'], ok: 0, why: '50 is also less than 400 and 800, but an else if chain stops at the first match.' },
  trouble: [['The number never changes', 'A0 must join the column where the photoresistor and the 10k resistor meet.'], ['Your numbers are different from mine', 'They will be. Watch the values in your own room and pick your own limits.']] },

{ id: 'lm35', part: 'lm35', title: 'LM35 thermometer', make: 'The temperature in Celsius and Fahrenheit.',
  parts: [{ type: 'lm35', id: 'lm', pins: { OUT: 'A0' } }],
  what: ['The LM35 is a small black sensor with one flat side. Its middle leg gives 10 millivolts for every degree Celsius. At 29 degrees that is 0.29 volts.', 'It looks exactly like a transistor. Read the text on the flat side before you use it. In backwards it gets hot enough to burn you.'],
  how: 'Turn the reading back into volts, then multiply by 100 to get degrees.',
  cpp: { name: 'float and integer division', text: 'int cannot hold 29.4, but float can. Watch out when dividing: 5 / 2 is 2 in C++, because both sides are whole numbers and the rest is thrown away. Write 5.0 / 2 and you get 2.5. One decimal number is enough to switch the maths over.' },
  code: `const int SENSOR = A0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int reading = analogRead(SENSOR);
  float volts = reading * 5.0 / 1023.0;
  float celsius = volts * 100.0;
  float fahrenheit = celsius * 9.0 / 5.0 + 32.0;

  Serial.print(celsius, 1);        // 1 digit after the dot
  Serial.print(" C   ");
  Serial.print(fahrenheit, 1);
  Serial.println(" F");
  delay(500);
}`,
  walk: [['float volts = reading * 5.0 / 1023.0;', '5.0 is a float, so the whole sum is done with decimals.'], ['float celsius = volts * 100.0;', '0.01 volts per degree, so volts times 100 is degrees.'], ['Serial.print(celsius, 1);', 'The second number is how many digits to show after the dot.']],
  go: 'Press Run, open Serial and move the Temperature slider.',
  challenge: { text: 'One reading is jumpy. Take 10 readings and use the average.', hint: 'Add them up in a for loop, starting from long total = 0, then divide by 10.0.', sol: [['int reading = analogRead(SENSOR);', 'long total = 0;\n  for (int i = 0; i < 10; i++) {\n    total += analogRead(SENSOR);\n    delay(2);\n  }\n  float reading = total / 10.0;']] },
  quiz: { q: 'What is the value of 7 / 2 in C++?', a: ['3', '3.5', '4'], ok: 0, why: 'Two whole numbers give a whole number. The .5 is cut off, not rounded.' },
  trouble: [['It shows over 100 degrees or gets hot', 'Unplug it now. The two outer legs are swapped.'], ['It jumps in steps of about half a degree', 'That is the limit of the Uno: one step of analogRead is 0.0049 volts, or 0.49 degrees.']] },

{ id: 'tilt', part: 'tilt', title: 'Tilt switch', make: 'A counter for how many times something was tipped.',
  parts: [{ type: 'tilt', id: 'tilt', pins: { A: 2 } }],
  what: ['Inside the metal can a small ball rolls onto two contacts. Upright, the ball joins them. Tip it over and the ball rolls away, so the circuit opens. It is a switch worked by gravity.'],
  how: 'Wired like the button: one leg to pin 2 with INPUT_PULLUP, the other to GND. Upright reads LOW. Tipped reads HIGH.',
  cpp: { name: 'Remembering the last value', text: 'To count events you must notice the change, not the state. Keep the previous reading in a variable that lives outside loop(). Compare it with the new one, and store the new one at the end. A variable made outside every function is global: it keeps its value between rounds of loop().' },
  code: `const int TILT = 2;

int lastState = LOW;     // global: remembered between loops
int tips = 0;

void setup() {
  Serial.begin(9600);
  pinMode(TILT, INPUT_PULLUP);
}

void loop() {
  int state = digitalRead(TILT);

  if (state != lastState) {          // something changed
    if (state == HIGH) {             // it was tipped over
      tips++;
      Serial.print("Tipped ");
      Serial.print(tips);
      Serial.println(" times");
    }
    lastState = state;
    delay(50);                       // let the ball settle
  }
}`,
  walk: [['int lastState = LOW;', 'Lives outside loop(), so it is not wiped each round.'], ['if (state != lastState)', '!= means "not equal". True only at the moment of change.'], ['delay(50);', 'The ball bounces for a few milliseconds and would count twice. Waiting it out is called debouncing.']],
  go: 'Press Run, open Serial, then tap the tilt switch in the 3D view.',
  challenge: { text: 'After five tips, print "Stop shaking me!" and start counting from zero again.', hint: 'Put an if (tips >= 5) after the count goes up.', sol: [['Serial.println(" times");', 'Serial.println(" times");\n      if (tips >= 5) {\n        Serial.println("Stop shaking me!");\n        tips = 0;\n      }']], check: P => /Stop shaking me!/i.test(P.ser) },
  quiz: { q: 'What goes wrong if lastState is created inside loop()?', a: ['It is reset every round, so it cannot remember', 'Nothing', 'It uses too much memory'], ok: 0, why: 'A variable made inside a function disappears when the function ends.' },
  trouble: [['It counts when nobody touches it', 'Vibration. Raise the delay(50) or press the switch firmly into the breadboard.']] },

{ id: 'flame', part: 'flame', title: 'Flame sensor', make: 'A fire alarm that flashes without freezing the program.',
  parts: [{ type: 'flame', id: 'fl', pins: { S: 'A0' } }],
  what: ['The black part that looks like an LED is a photodiode. It is blind to normal light but reacts to infrared, the kind a flame gives off. It can notice a lighter from about half a metre away.', 'Sunlight and hot bulbs have infrared too, so do not point it at a window. Test with a lighter, at a safe distance, with nothing around that can catch fire. It is for learning, not for protecting a house.'],
  how: 'It sits backwards in the circuit, with its short leg to 5V. With a 10k resistor below it, more infrared lets more current through, so the voltage at A0 rises.',
  cpp: { name: 'Timing with millis()', text: 'delay() stops everything. An alarm that sleeps for a second can miss a fire. millis() returns how many milliseconds the board has been running. Save the time of the last action, and act again when enough time has passed. The loop never stops, so the sensor is checked thousands of times a second.' },
  code: `const int FLAME = A0;
const int LED = 13;
const int LIMIT = 300;             // above this means fire

unsigned long lastFlash = 0;
bool ledOn = false;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  int heat = analogRead(FLAME);

  if (heat > LIMIT) {
    if (millis() - lastFlash >= 100) {   // 100 ms since the last flash?
      lastFlash = millis();
      ledOn = !ledOn;                    // swap true and false
      digitalWrite(LED, ledOn);
      Serial.print("FIRE ");
      Serial.println(heat);
    }
  } else {
    digitalWrite(LED, LOW);
  }
}`,
  walk: [['unsigned long lastFlash = 0;', 'millis() gets large quickly. unsigned long holds up to about 4.2 billion, which is 49 days of milliseconds.'], ['if (millis() - lastFlash >= 100)', 'Now minus then is the time that passed. This is the pattern to remember.'], ['ledOn = !ledOn;', '! means not. It turns true into false and false into true.']],
  go: 'Press Run and raise the Flame slider. Watch the small L light on the Uno.',
  challenge: { text: 'Make it flash faster when the fire is closer.', hint: 'Work out the wait with map(heat, LIMIT, 1023, 400, 40) and compare against that.', sol: [['if (millis() - lastFlash >= 100) {   // 100 ms since the last flash?', 'unsigned long wait = map(heat, LIMIT, 1023, 400, 40);\n    if (millis() - lastFlash >= wait) {']] },
  quiz: { q: 'Why not just use delay(100) here?', a: ['During delay the Uno cannot check the sensor', 'delay is less accurate', 'delay does not work in an if'], ok: 0, why: 'For one LED it hardly matters. Once you have a display, a buzzer and three sensors, delay makes everything wait for everything else.' },
  trouble: [['It always reads high', 'Sunlight or a hot bulb. Turn it away, or raise LIMIT.'], ['It always reads close to 0', 'Turn the sensor round. Its short leg goes to the red rail.']] },

{ id: 'seven-segment', part: 'seg1', title: '1-digit display', make: 'A digit that counts 0 to 9.',
  parts: [{ type: 'seg1', id: 'seg' }],
  what: ['Seven LEDs shaped like bars, named a to g, plus a dot. Light the right bars and you see a number. For 1 you need b and c. For 8 you need all of them.', 'The kit display is common cathode: all the minus sides are joined to the two middle legs.'],
  how: 'Each bar has its own pin, 2 to 8. One resistor on the shared leg keeps the wiring small. The digits with more bars look slightly dimmer because they share its current. If you have seven spare resistors, use one per bar instead.',
  cpp: { name: 'Arrays of arrays', text: 'A table is an array where every item is another array. digits[10][7] has ten rows of seven columns. Two numbers in brackets pick a cell: digits[4][0] is bar a of the digit 4. byte is a small whole number from 0 to 255, and uses half the memory of an int.' },
  code: `//                  a  b  c  d  e  f  g
const int bars[] = {2, 3, 4, 5, 6, 7, 8};

const byte digits[10][7] = {
  {1, 1, 1, 1, 1, 1, 0},   // 0
  {0, 1, 1, 0, 0, 0, 0},   // 1
  {1, 1, 0, 1, 1, 0, 1},   // 2
  {1, 1, 1, 1, 0, 0, 1},   // 3
  {0, 1, 1, 0, 0, 1, 1},   // 4
  {1, 0, 1, 1, 0, 1, 1},   // 5
  {1, 0, 1, 1, 1, 1, 1},   // 6
  {1, 1, 1, 0, 0, 0, 0},   // 7
  {1, 1, 1, 1, 1, 1, 1},   // 8
  {1, 1, 1, 1, 0, 1, 1}    // 9
};

void setup() {
  for (int i = 0; i < 7; i++) {
    pinMode(bars[i], OUTPUT);
  }
}

void show(int number) {
  for (int i = 0; i < 7; i++) {
    digitalWrite(bars[i], digits[number][i]);
  }
}

void loop() {
  for (int n = 0; n <= 9; n++) {
    show(n);
    delay(700);
  }
}`,
  walk: [['const byte digits[10][7]', 'Ten digits, seven bars each. 1 is on, 0 is off.'], ['pinMode(bars[i], OUTPUT);', 'A loop over an array sets up seven pins in one line.'], ['digits[number][i]', 'Row first, then column. show(4) reads the row for 4.']],
  challenge: { text: 'Count down from 9 to 0 instead.', hint: 'Start at 9, keep going while n >= 0, and use n--.', sol: [['for (int n = 0; n <= 9; n++) {', 'for (int n = 9; n >= 0; n--) {']] },
  quiz: { q: 'What is digits[1][2]?', a: ['1, because the digit 1 uses bar c', '0', '2'], ok: 0, why: 'Row 1 is {0, 1, 1, 0, 0, 0, 0}. Position 2 is the third value, which is bar c.' },
  trouble: [['Everything is inverted', 'You have a common anode display. Join the middle leg to 5V instead of GND and swap 1 and 0 with !digits[number][i].'], ['Wrong bars light up', 'Two wires are swapped. Light them one at a time and compare with the picture.']] },

{ id: 'shift-register', part: 'sr595', title: '74HC595 shift register', make: 'The same digit, using 3 pins instead of 7.',
  parts: [{ type: 'sr595', id: 'sr' }],
  what: ['The Uno runs out of pins fast. The 74HC595 chip takes eight on/off values one after another through a single wire, then shows them on eight outputs at once.'],
  how: 'Three wires. Data says 0 or 1. Clock says "take that one now". Latch says "show them". Every chip has a notch at one end. With the notch on the left, leg 1 is at the bottom left.',
  cpp: { name: 'Bits and bytes', text: 'A byte is eight bits, eight ones and zeros. Write one directly with 0b in front: 0b00000110. The bit on the far right is number 0. Here each bit is one bar of the digit, so a whole digit fits in one byte.' },
  code: `const int DATA = 11;
const int LATCH = 12;
const int CLOCK = 13;

//                   .gfedcba
const byte digits[] = {
  0b00111111,   // 0
  0b00000110,   // 1
  0b01011011,   // 2
  0b01001111,   // 3
  0b01100110,   // 4
  0b01101101,   // 5
  0b01111101,   // 6
  0b00000111,   // 7
  0b01111111,   // 8
  0b01101111    // 9
};

void setup() {
  pinMode(DATA, OUTPUT);
  pinMode(LATCH, OUTPUT);
  pinMode(CLOCK, OUTPUT);
}

void show(byte pattern) {
  digitalWrite(LATCH, LOW);
  shiftOut(DATA, CLOCK, MSBFIRST, pattern);
  digitalWrite(LATCH, HIGH);     // now show all 8 at once
}

void loop() {
  for (int n = 0; n < 10; n++) {
    show(digits[n]);
    delay(700);
  }
}`,
  walk: [['0b00000110', 'Bits 1 and 2 are on. Those are bars b and c, which make a 1.'], ['shiftOut(DATA, CLOCK, MSBFIRST, pattern);', 'Sends eight bits, the leftmost first, with a clock pulse for each.'], ['digitalWrite(LATCH, HIGH);', 'Outputs change only when the latch goes HIGH, so you never see half a digit.']],
  challenge: { text: 'Light the dot on every even number.', hint: 'The dot is bit 7. Use digits[n] | 0b10000000 to switch it on. n % 2 == 0 is true for even numbers.', sol: [['show(digits[n]);', 'if (n % 2 == 0) {\n      show(digits[n] | 0b10000000);   // | switches a bit on\n    } else {\n      show(digits[n]);\n    }']], check: P => P.s.sr.vis?.[7] > .9 },
  quiz: { q: 'How many Uno pins do you need for two of these chips in a chain (16 outputs)?', a: ['Still 3', '6', '16'], ok: 0, why: 'Q7S, the last output, feeds the next chip. Clock and latch are shared.' },
  trouble: [['Nothing lights', 'Check the 4th leg on the top edge (OE) goes to GND and the 7th (MR) goes to 5V.'], ['Digits look scrambled', 'Two of the wires between chip and display are swapped, or the code uses LSBFIRST.']] },

{ id: 'four-digit', part: 'seg4', title: '4-digit display', make: 'A stopwatch counting tenths of a second.',
  parts: [{ type: 'seg4', id: 'seg' }],
  what: ['Four digits that share the same seven bar pins. Each digit has one extra leg that switches it on. That gives 12 legs instead of 32.', 'Some kits have this as a bare display with 12 legs, like here. If yours has only 4 pins and a chip on the back, it is a TM1637 module and needs the TM1637Display library.'],
  how: 'Only one digit is lit at any moment. We jump through all four so fast that your eye sees them together. This is called multiplexing. A digit is on when its leg is LOW.',
  cpp: { name: 'Splitting numbers with / and %', text: '% gives the remainder of a division. 1234 % 10 is 4, the last digit. 1234 / 10 is 123, with the last digit gone. Repeat the two and you can take any number apart, digit by digit.' },
  code: `const int bars[] = {2, 3, 4, 5, 6, 7, 8};     // a b c d e f g
const int digitPins[] = {10, 11, 12, 13};     // left to right

const byte digits[] = {0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110,
                       0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111};

void setup() {
  for (int i = 0; i < 7; i++) pinMode(bars[i], OUTPUT);
  for (int i = 0; i < 4; i++) {
    pinMode(digitPins[i], OUTPUT);
    digitalWrite(digitPins[i], HIGH);     // HIGH means this digit is off
  }
}

void showDigit(int place, int value) {
  for (int i = 0; i < 7; i++) {
    digitalWrite(bars[i], bitRead(digits[value], i));
  }
  digitalWrite(digitPins[place], LOW);    // on
  delay(3);
  digitalWrite(digitPins[place], HIGH);   // off
}

void loop() {
  int number = (millis() / 100) % 10000;  // tenths of a second

  showDigit(0, number / 1000);
  showDigit(1, number / 100 % 10);
  showDigit(2, number / 10 % 10);
  showDigit(3, number % 10);
}`,
  walk: [['bitRead(digits[value], i)', 'Picks bit number i out of the byte: 1 or 0.'], ['number / 100 % 10', 'For 1234: 1234 / 100 is 12, and 12 % 10 is 2. The second digit.'], ['delay(3);', '3 ms per digit, 12 ms for all four. That is about 80 times a second, too fast to see.']],
  go: 'Press Run. Then try Slow motion to see that only one digit is ever on.',
  challenge: { text: 'Change delay(3) to delay(100) and watch what happens. Then make it count whole seconds.', hint: 'millis() / 1000 is seconds. Put the delay back to 3 first.', sol: [['(millis() / 100) % 10000;  // tenths of a second', '(millis() / 1000) % 10000; // whole seconds']] },
  quiz: { q: 'What is 5678 / 10 % 10?', a: ['7', '8', '567'], ok: 0, why: '5678 / 10 is 567, and 567 % 10 is 7.' },
  trouble: [['All four digits show the same number', 'The digit legs are all LOW at once. Check that each has its own pin.'], ['Ghost bars on the next digit', 'Make sure the digit goes HIGH before you change the bars.']] },

{ id: 'servo', part: 'servo', title: 'Servo motor', make: 'An arm that sweeps from side to side.',
  parts: [{ type: 'servo', id: 'sv', pins: { S: 9 } }], lib: 'Servo (already in the Arduino IDE)',
  what: ['A servo is a motor that goes to an angle and holds it, from 0 to 180 degrees. Inside are a small motor, gears and a knob that tells it where it is.', 'Brown wire is GND, red is 5V, orange is the signal.'],
  how: 'The Uno sends a short pulse 50 times a second. The length of the pulse sets the angle. The Servo library takes care of that.',
  cpp: { name: 'Libraries and objects', text: 'A library is code someone else wrote for you. #include brings it in. Servo is a new type from that library, and Servo arm; creates an object of that type. An object keeps its own data and has its own functions, which you reach with a dot: arm.write(90).' },
  code: `#include <Servo.h>

Servo arm;                 // one Servo object called arm

void setup() {
  arm.attach(9);           // its signal wire is on pin 9
}

void loop() {
  for (int angle = 0; angle <= 180; angle++) {
    arm.write(angle);
    delay(12);
  }
  for (int angle = 180; angle >= 0; angle--) {
    arm.write(angle);
    delay(12);
  }
}`,
  walk: [['#include <Servo.h>', 'Brings in the library. No semicolon on this line.'], ['Servo arm;', 'Same shape as int count; but the type is Servo.'], ['arm.attach(9);', 'Tells this object which pin it controls.'], ['arm.write(angle);', 'Asks the servo to go to that angle. It takes a moment to get there.']],
  challenge: { text: 'Make it act like a door lock: jump to 0, wait 2 seconds, jump to 90, wait 2 seconds.', hint: 'You do not need any loops. Just write, delay, write, delay.', sol: [['for (int angle = 0; angle <= 180; angle++) {\n    arm.write(angle);\n    delay(12);\n  }\n  for (int angle = 180; angle >= 0; angle--) {\n    arm.write(angle);\n    delay(12);\n  }', 'arm.write(0);      // locked\n  delay(2000);\n  arm.write(90);     // open\n  delay(2000);']], check: P => { const a = P.s.sv.ang; if (a > 91.5 && P.R.t > 1e6) P.m.bad = 1; if (a < 1) P.m.a = P.m.a || P.R.t; if (P.m.a && Math.abs(a - 90) < 1 && P.R.t - P.m.a > 1.8e6) P.m.b = 1; return P.m.b && !P.m.bad; } },
  quiz: { q: 'In arm.write(90), what is arm?', a: ['An object, made from the Servo type', 'A library', 'A pin'], ok: 0, why: 'You could create Servo arm; and Servo leg; and each would keep its own pin and angle.' },
  trouble: [['The Uno restarts when the servo moves', 'The servo pulls more current than USB likes. Power the servo from a separate 5V supply and join its GND to the Uno.'], ['It buzzes at the ends', 'Cheap servos cannot reach a full 0 or 180. Stay between 10 and 170.']] },

{ id: 'stepper', part: 'stepper', title: 'Stepper motor', make: 'Exactly one full turn forward, then one back.',
  parts: [{ type: 'stepper', id: 'st' }], lib: 'Stepper (already in the Arduino IDE)',
  what: ['A stepper turns in tiny, exact steps. The 28BYJ-48 in your kit has gears inside, so one full turn is 2048 steps. That is less than a fifth of a degree each.', 'The Uno cannot power it directly. The green driver board has a ULN2003 chip that switches the bigger current. Its four lights show which coils are on.'],
  how: 'Four coils are switched on in order and the magnet inside follows. Get the order wrong and it shakes instead of turning. That is why the pins below are written 8, 10, 9, 11.',
  cpp: { name: 'Negative numbers and named constants', text: 'step(2048) goes one way, step(-2048) goes the other. The minus sign is all it takes. When a number has a meaning, like 2048 steps per turn, name it. STEPS_PER_TURN / 4 tells you far more than 512 does.' },
  code: `#include <Stepper.h>

const int STEPS_PER_TURN = 2048;

// the order is IN1, IN3, IN2, IN4
Stepper motor(STEPS_PER_TURN, 8, 10, 9, 11);

void setup() {
  motor.setSpeed(12);              // turns per minute
}

void loop() {
  motor.step(STEPS_PER_TURN);      // one turn forward
  delay(500);
  motor.step(-STEPS_PER_TURN);     // one turn back
  delay(500);
}`,
  walk: [['Stepper motor(STEPS_PER_TURN, 8, 10, 9, 11);', 'Some objects need values when they are created. Here: steps per turn, then the four pins.'], ['motor.setSpeed(12);', 'This motor cannot do much more than 15 turns a minute. Ask for more and it just hums.'], ['motor.step(-STEPS_PER_TURN);', 'The program waits here until the turn is finished.']],
  challenge: { text: 'Move like the second hand of a clock: a small jump every second, 12 jumps for one turn.', hint: 'One jump is STEPS_PER_TURN / 12. Moving takes time too, so wait a little less than a second.', sol: [['motor.step(STEPS_PER_TURN);      // one turn forward\n  delay(500);\n  motor.step(-STEPS_PER_TURN);     // one turn back\n  delay(500);', 'motor.step(STEPS_PER_TURN / 12);  // 170 steps\n  delay(580);']] },
  quiz: { q: 'How do you turn exactly a quarter turn backwards?', a: ['motor.step(-STEPS_PER_TURN / 4)', 'motor.step(90)', 'motor.setSpeed(-1)'], ok: 0, why: 'The motor counts steps, not degrees, and the minus sign sets the direction.' },
  trouble: [['It shakes but does not turn', 'The pin order is wrong. Check IN1 to IN4 go to 8, 9, 10, 11 and the code says 8, 10, 9, 11.'], ['It gets warm', 'Normal. The coils stay powered while it holds still.']] },

{ id: 'lcd', part: 'lcd', title: 'LCD screen', make: 'Two lines of your own text and a running clock.',
  parts: [{ type: 'lcd', id: 'lcd' }], lib: 'LiquidCrystal I2C by Frank de Brabander',
  what: ['16 characters across, 2 lines. The small black board on the back lets it work with only two signal wires, SDA and SCL. This is called I2C, and many devices can share the same two wires.'],
  how: 'On the Uno, SDA is always A4 and SCL is always A5. Each I2C device has an address. Most of these screens use 0x27, some use 0x3F.',
  cpp: { name: 'Text: String and char arrays', text: 'Text goes in double quotes. String is the easy type: join pieces with +, ask for .length(). It uses a lot of memory, so many sketches use a char array instead. snprintf fills one from a template: %02d means a whole number, two digits wide, with a zero in front if needed.' },
  code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);   // address, columns, rows

String name = "Ama";

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);                // column 0, row 0
  lcd.print("Hello " + name);
}

void loop() {
  unsigned long seconds = millis() / 1000;
  int mins = seconds / 60;
  int secs = seconds % 60;

  char line[17];                      // 16 letters + the end mark
  snprintf(line, sizeof(line), "On for %02d:%02d", mins, secs);

  lcd.setCursor(0, 1);
  lcd.print(line);
  delay(200);
}`,
  walk: [['LiquidCrystal_I2C lcd(0x27, 16, 2);', '0x means hexadecimal, a way of writing numbers in base 16. 0x27 is 39.'], ['lcd.setCursor(0, 1);', 'Column first, then row. Both count from 0, so row 1 is the bottom line.'], ['"Hello " + name', 'Joining works because name is a String.'], ['char line[17];', 'Text in a char array always ends with a hidden zero, so 16 letters need 17 places.']],
  challenge: { text: 'Put your own name on the screen, and centre it.', hint: 'The free space is 16 - text.length(). Start at half of that.', sol: [['lcd.setCursor(0, 0);                // column 0, row 0\n  lcd.print("Hello " + name);', 'String text = "Hello " + name;\n  lcd.setCursor((16 - text.length()) / 2, 0);\n  lcd.print(text);']], check: P => { const l = P.s.lcd.text()[0], t = l.trim(), a = l.length - l.trimStart().length, b = l.length - l.trimEnd().length; return t.length > 2 && a > 0 && Math.abs(a - b) < 2; } },
  quiz: { q: 'You want to print at the start of the bottom line. Which call?', a: ['lcd.setCursor(0, 1)', 'lcd.setCursor(1, 0)', 'lcd.setCursor(1, 2)'], ok: 0, why: 'Column 0, row 1.' },
  trouble: [['Backlight on, but no text', 'Turn the small blue screw on the back until letters appear. It sets the contrast.'], ['Still nothing', 'Try address 0x3F.'], ['Old letters stay on screen', 'Printing does not clear what was there. Print spaces after the text, or call lcd.clear() once.']] },

{ id: 'dht11', part: 'dht11', title: 'DHT11 climate sensor', make: 'Temperature and humidity, with a check for bad readings.',
  parts: [{ type: 'dht11', id: 'dht' }], lib: 'DHT sensor library by Adafruit (say yes when it offers to install Adafruit Unified Sensor too)',
  what: ['The blue box with holes measures temperature from 0 to 50 degrees, give or take 2, and humidity, give or take 5 percent. It has a small chip that sends finished numbers over one wire.'],
  how: 'It is slow. Ask at most once every second or two. If you ask too often the library just repeats the last answer.',
  cpp: { name: 'Checking for errors and leaving early', text: 'Sensors fail: a wire slips, a message is garbled. The library then returns nan, "not a number". isnan() tests for it. return leaves the function at once. Inside loop() that means: skip the rest and start again from the top.' },
  code: `#include <DHT.h>

DHT dht(2, DHT11);          // signal on pin 2, sensor type DHT11

void setup() {
  Serial.begin(9600);
  dht.begin();
}

void loop() {
  delay(2000);              // this sensor needs time

  float humidity = dht.readHumidity();
  float temp = dht.readTemperature();

  if (isnan(humidity) || isnan(temp)) {
    Serial.println("No answer from the sensor. Check the wires.");
    return;                 // skip the rest, start loop() again
  }

  Serial.print("Temp ");
  Serial.print(temp, 0);
  Serial.print(" C   Humidity ");
  Serial.print(humidity, 0);
  Serial.println(" %");
}`,
  walk: [['DHT dht(2, DHT11);', 'The type is DHT, the object is dht. C++ treats capitals as different letters.'], ['isnan(humidity) || isnan(temp)', '|| means or. True if either reading failed.'], ['return;', 'Leaves loop() early. The board calls loop() again right after.']],
  go: 'Press Run, open Serial, and move the two sliders. The first reading takes two seconds.',
  challenge: { text: 'Print "Feels sticky" when it is above 28 degrees and above 65 percent at the same time.', hint: '&& means and. Both sides must be true.', sol: [['Serial.println(" %");', 'Serial.println(" %");\n  if (temp > 28 && humidity > 65) {\n    Serial.println("Feels sticky");\n  }']], check: P => /feels sticky/i.test(P.ser) },
  quiz: { q: 'temp is nan. What is temp > 28?', a: ['false', 'true', 'An error'], ok: 0, why: 'Every comparison with nan is false. Without the isnan check your program would quietly act as if it were cold.' },
  trouble: [['Always "No answer from the sensor"', 'The pin order differs between makers. Follow the letters S, + and - printed on your board.'], ['DHT.h: No such file', 'The library is not installed. See "Real board" in the menu.']] },

{ id: 'joystick', part: 'joystick', title: 'Joystick', make: 'Left, right, up, down and click, as words.',
  parts: [{ type: 'joystick', id: 'joy' }],
  what: ['Two potentiometers at right angles, with a push button underneath. Let go and springs bring it back to the middle.'],
  how: 'VRx and VRy each give 0 to 1023. The middle is about 512, but never exactly. So we leave a dead zone around it. SW is the button, wired inside to GND, so it needs INPUT_PULLUP.',
  cpp: { name: 'Combining conditions', text: '&& means and: both must be true. || means or: at least one. ! means not. Use brackets to make the order clear. x > 400 && x < 600 is how you write "x is between 400 and 600". Writing 400 < x < 600 compiles, but does not mean that.' },
  code: `const int X = A0;
const int Y = A1;
const int CLICK = 2;

void setup() {
  Serial.begin(9600);
  pinMode(CLICK, INPUT_PULLUP);
}

void loop() {
  int x = analogRead(X);
  int y = analogRead(Y);
  bool pressed = (digitalRead(CLICK) == LOW);

  bool centred = (x > 400 && x < 620) && (y > 400 && y < 620);

  if (pressed) {
    Serial.println("click");
  } else if (centred) {
    Serial.println("middle");
  } else if (x <= 400) {
    Serial.println("left");
  } else if (x >= 620) {
    Serial.println("right");
  } else if (y <= 400) {
    Serial.println("up");
  } else {
    Serial.println("down");
  }
  delay(200);
}`,
  walk: [['bool pressed = (digitalRead(CLICK) == LOW);', 'bool holds true or false. A comparison gives exactly that, so you can store it.'], ['(x > 400 && x < 620)', 'Both must be true: x is inside the dead zone.']],
  go: 'Press Run, open Serial, then drag the stick. A quick tap clicks it.',
  challenge: { text: 'Print the direction only when it changes, instead of five times a second.', hint: 'Work out the word first and keep it in a String. Compare with the last word, like in the tilt lesson.', sol: [['const int CLICK = 2;', 'const int CLICK = 2;\nString last = "";'], ['if (pressed) {\n    Serial.println("click");\n  } else if (centred) {\n    Serial.println("middle");\n  } else if (x <= 400) {\n    Serial.println("left");\n  } else if (x >= 620) {\n    Serial.println("right");\n  } else if (y <= 400) {\n    Serial.println("up");\n  } else {\n    Serial.println("down");\n  }\n  delay(200);', 'String now;\n  if (pressed) now = "click";\n  else if (centred) now = "middle";\n  else if (x <= 400) now = "left";\n  else if (x >= 620) now = "right";\n  else if (y <= 400) now = "up";\n  else now = "down";\n\n  if (now != last) {\n    Serial.println(now);\n    last = now;\n  }\n  delay(20);']] },
  quiz: { q: 'x is 700 and y is 500. What is (x > 600 || y > 600)?', a: ['true', 'false', '1200'], ok: 0, why: 'Only one side of || has to be true.' },
  trouble: [['Up and down are swapped', 'It depends which way you hold the board. Swap the words, or use 1023 - y.'], ['The click never shows', 'SW needs INPUT_PULLUP.']] },

{ id: 'keypad', part: 'keypad', title: '4x4 keypad', make: 'Type a PIN and find out if it is right.',
  parts: [{ type: 'keypad', id: 'pad' }], lib: 'Keypad by Mark Stanley and Alexander Brevig',
  what: ['16 keys but only 8 wires. The keys sit where 4 row wires cross 4 column wires. Pressing a key joins its row to its column.'],
  how: 'The library switches one column at a time and looks at the rows. It does this so quickly that it always knows which crossing is pressed.',
  cpp: { name: 'char and building up text', text: 'char holds one character and uses single quotes: \'5\'. Text uses double quotes. The character \'5\' is not the number 5, it is code 53. To collect typing, add each char to a String with +=, and compare the whole thing when the person is done.' },
  code: `#include <Keypad.h>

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

const String PIN_CODE = "1957";
String typed = "";

void setup() {
  Serial.begin(9600);
  Serial.println("Type the PIN, then #");
}

void loop() {
  char key = pad.getKey();
  if (!key) return;                 // nothing pressed

  if (key == '#') {
    if (typed == PIN_CODE) Serial.println("Correct");
    else Serial.println("Wrong PIN");
    typed = "";
  } else {
    typed += key;
    Serial.println(typed);
  }
}`,
  walk: [['char keys[ROWS][COLS]', 'The map from position to character, laid out like the real thing.'], ['if (!key) return;', 'getKey() gives 0 when nothing is pressed, and 0 counts as false.'], ["if (key == '#')", 'Single quotes, because key is one character.'], ['typed += key;', 'Adds the character to the end of the text.']],
  go: 'Press Run, open Serial, then press keys on the 3D keypad. The PIN is 1957.',
  challenge: { text: 'Make * clear what was typed, and print stars instead of the real digits.', hint: 'Handle \'*\' in an else if. For the stars, print one per character with a for loop up to typed.length().', sol: [['} else {\n    typed += key;\n    Serial.println(typed);\n  }', "} else if (key == '*') {\n    typed = \"\";\n    Serial.println(\"Cleared\");\n  } else {\n    typed += key;\n    for (unsigned int i = 0; i < typed.length(); i++) Serial.print('*');\n    Serial.println();\n  }"]] },
  quiz: { q: 'Which one is a char?', a: ["'7'", '"7"', '7'], ok: 0, why: 'Single quotes make a char, double quotes make text, and no quotes make a number.' },
  trouble: [['Keys give the wrong character', 'The ribbon is connected the other way round. Turn the plug, or reverse the pin lists.'], ['No keys work', 'Push the pins fully into the ribbon socket. They slip out easily.']] },

{ id: 'ir-remote', part: 'irrecv', title: 'Infrared remote', make: 'Control the board from across the room.',
  parts: [{ type: 'irrecv', id: 'ir' }], lib: 'IRremote by shirriff, z3t0, ArminJo (version 4 or 5)',
  what: ['The little black part with a bump is a receiver tuned to remote controls. The remote blinks an invisible light 38,000 times a second, in a pattern that is different for each key.', 'Take the plastic tab out of the remote battery first. You can check a remote with your phone camera: the front LED glows purple on the screen.'],
  how: 'The library turns each pattern into a number called the command. First find out which number belongs to which key, then react to it.',
  cpp: { name: 'switch and case', text: 'When one value decides between many options, switch is tidier than a long else if chain. Each case ends with break. Without it, the program falls through and runs the next case as well. default catches everything you did not list.' },
  code: `#include <IRremote.hpp>

const int RECEIVER = 2;
const int LED = 13;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
  IrReceiver.begin(RECEIVER);
}

void loop() {
  if (IrReceiver.decode()) {
    int command = IrReceiver.decodedIRData.command;

    switch (command) {
      case 0x0C:
        Serial.println("Key 1: light on");
        digitalWrite(LED, HIGH);
        break;
      case 0x18:
        Serial.println("Key 2: light off");
        digitalWrite(LED, LOW);
        break;
      default:
        Serial.print("Other key, code 0x");
        Serial.println(command, HEX);
    }
    IrReceiver.resume();       // ready for the next key
  }
}`,
  walk: [['if (IrReceiver.decode())', 'True when a full signal has arrived.'], ['switch (command)', 'Jumps to the case with the same value.'], ['break;', 'Leaves the switch. Remove one and see what happens.'], ['IrReceiver.resume();', 'Without this you receive one key and then nothing more.']],
  go: 'Press Run, open Serial, then press keys on the remote in the 3D view.',
  challenge: { text: 'Find the code of the + key and make it blink the light three times.', hint: 'Run the sketch, press + and read its code in Serial. Then add a new case with a for loop inside.', sol: [['default:', 'case 0x15:\n        for (int i = 0; i < 3; i++) {\n          digitalWrite(LED, HIGH);\n          delay(150);\n          digitalWrite(LED, LOW);\n          delay(150);\n        }\n        break;\n      default:']] },
  quiz: { q: 'You forget break after case 0x0C. What does key 1 do?', a: ['Turns the light on, then straight off again', 'Nothing', 'Turns the light on as normal'], ok: 0, why: 'It falls through into the next case and runs that too.' },
  trouble: [['An old tutorial gives errors', 'Version 5 of the library dropped the old names. IrReceiver.begin(pin) with just the pin works in both version 4 and 5.'], ['Your codes are different', 'Many remotes look alike but send different codes. Use the ones you see in Serial.'], ['It works, then stops', 'IrReceiver.resume() is missing or never reached.']] },

{ id: 'dot-matrix', part: 'matrix', title: '8x8 dot matrix', make: 'A beating heart, drawn in ones and zeros.',
  parts: [{ type: 'matrix', id: 'mx' }], lib: 'LedControl by Eberhard Fahle',
  what: ['64 LEDs in a square. The MAX7219 chip on the board keeps them all lit, so your sketch only says which ones.', 'Some kits have only the bare square with 16 legs and no board. It needs one Uno pin per leg and eight resistors, and this code will not drive it. A MAX7219 board is the easier way.'],
  how: 'You send one byte per row. Each bit is one dot.',
  cpp: { name: 'Pictures in binary, and nested loops', text: 'Eight bytes of eight bits is a picture you can see in the code. A loop inside a loop is a nested loop: for every row, the inner loop runs through all columns. That is how you visit every dot, 8 x 8 = 64 times.' },
  code: `#include <LedControl.h>

LedControl matrix(12, 11, 10, 1);   // DIN, CLK, CS, number of boards

const byte bigHeart[8] = {
  0b01100110,
  0b11111111,
  0b11111111,
  0b11111111,
  0b01111110,
  0b00111100,
  0b00011000,
  0b00000000
};
const byte smallHeart[8] = {
  0b00000000,
  0b00100100,
  0b01111110,
  0b01111110,
  0b00111100,
  0b00011000,
  0b00000000,
  0b00000000
};

void setup() {
  matrix.shutdown(0, false);        // wake the chip up
  matrix.setIntensity(0, 8);        // 0 to 15
  matrix.clearDisplay(0);
}

void draw(const byte picture[]) {
  for (int row = 0; row < 8; row++) {
    matrix.setRow(0, row, picture[row]);
  }
}

void loop() {
  draw(bigHeart);
  delay(500);
  draw(smallHeart);
  delay(500);
}`,
  walk: [['0b01100110', 'Read it as a row of dots: off, on, on, off, off, on, on, off.'], ['void draw(const byte picture[])', 'A function can take a whole array. const promises it will only look, not change.'], ['matrix.setRow(0, row, picture[row]);', 'Board number 0, which row, and the eight dots.']],
  challenge: { text: 'Before the hearts, light all 64 dots one after another using a nested loop.', hint: 'matrix.setLed(0, row, col, true) switches on one dot.', sol: [['void loop() {', 'void loop() {\n  matrix.clearDisplay(0);\n  for (int row = 0; row < 8; row++) {\n    for (int col = 0; col < 8; col++) {\n      matrix.setLed(0, row, col, true);\n      delay(20);\n    }\n  }']], check: P => P.s.mx.on && P.s.mx.rows.every(r => r === 255) },
  quiz: { q: 'A loop of 8 with a loop of 8 inside it. How often does the inner line run?', a: ['64 times', '16 times', '8 times'], ok: 0, why: 'The inner loop runs fully, 8 times, for each of the 8 outer rounds.' },
  trouble: [['The picture is on its side', 'The boards are made in different orientations. Turn the board, or use setColumn instead of setRow.'], ['Nothing at all', 'The chip starts asleep. shutdown(0, false) wakes it.']] },

{ id: 'rfid', part: 'rfid', title: 'RFID card reader', make: 'A reader that knows your card from a stranger\'s.',
  parts: [{ type: 'rfid', id: 'rf' }], lib: 'MFRC522 by GithubCommunity',
  what: ['The reader makes a small radio field. A card in that field wakes up, with no battery, and sends its number, called a UID. The white card and the blue key tag in your kit each have their own.', 'This board runs on 3.3 volts. 5 volts on its power pin will kill it.'],
  how: 'It talks over SPI, a fast connection that always uses pins 11, 12 and 13 on the Uno, plus two pins you choose. The number is four bytes long.',
  cpp: { name: 'Functions that answer yes or no', text: 'A function can return a value. bool isMyCard() gives back true or false, so you can use it straight inside an if. To compare two lists, go through them together. The moment one pair differs, return false. If you reach the end, they match.' },
  code: `#include <SPI.h>
#include <MFRC522.h>

MFRC522 reader(10, 9);                          // SDA, RST

byte myCard[4] = {0x43, 0x8A, 0x1F, 0x2C};      // put your number here

void setup() {
  Serial.begin(9600);
  SPI.begin();
  reader.PCD_Init();
  Serial.println("Hold a card near the reader");
}

bool isMyCard() {
  for (int i = 0; i < 4; i++) {
    if (reader.uid.uidByte[i] != myCard[i]) return false;
  }
  return true;
}

void loop() {
  if (!reader.PICC_IsNewCardPresent()) return;
  if (!reader.PICC_ReadCardSerial()) return;

  Serial.print("Card number:");
  for (int i = 0; i < reader.uid.size; i++) {
    Serial.print(" 0x");
    Serial.print(reader.uid.uidByte[i], HEX);
  }
  Serial.println();

  if (isMyCard()) Serial.println("Welcome back");
  else Serial.println("I do not know this card");

  reader.PICC_HaltA();                          // done with this card
}`,
  walk: [['byte myCard[4]', 'The number to accept. Run the sketch, read your own card number in Serial, and type it here.'], ['bool isMyCard()', 'bool in front means the function returns true or false.'], ['return false;', 'Leaves the function at once. No need to check the other bytes.'], ['if (!reader.PICC_IsNewCardPresent()) return;', 'No card? Start loop() again.']],
  go: 'Press Run, open Serial, then tap the white card or the blue tag.',
  challenge: { text: 'Teach it the blue tag as well, so both are welcome.', hint: 'Read the tag number in Serial first. Give isMyCard a parameter, isMyCard(byte known[]), and call it for each one with || between.', sol: [['byte myCard[4] = {0x43, 0x8A, 0x1F, 0x2C};      // put your number here', 'byte myCard[4] = {0x43, 0x8A, 0x1F, 0x2C};\nbyte myTag[4] = {0x9C, 0x27, 0xB1, 0x53};'], ['bool isMyCard() {', 'bool isCard(byte known[]) {'], ['!= myCard[i]', '!= known[i]'], ['if (isMyCard())', 'if (isCard(myCard) || isCard(myTag))']], check: P => /9C[\s\S]*Welcome/i.test(P.ser) && P.s.rf.card === 'fob' },
  quiz: { q: 'Is a card number a safe secret?', a: ['No, it can be read and copied by anyone close enough', 'Yes, every number is encrypted'], ok: 0, why: 'The UID is sent to any reader that asks, and copy cards are cheap. Fine for learning, not for your front door.' },
  trouble: [['Nothing is ever read', 'Many boards arrive with loose header pins. They must be soldered, just pushing them in is not enough.'], ['It worked once, then never again', 'Check it is on 3.3V, not 5V.']] },

{ id: 'clock', part: 'rtc', title: 'DS1302 clock', make: 'The real time and date, that survives a power cut.',
  parts: [{ type: 'rtc', id: 'rtc' }], lib: 'Ds1302 by Rafa Couto',
  what: ['millis() starts from zero every time the board restarts. This module has its own crystal and a coin battery, so it keeps the time even when the Uno is off.'],
  how: 'You set the time once. After that the module counts by itself and you only read it. It drifts a few seconds a day, so correct it now and then.',
  cpp: { name: 'struct: values that belong together', text: 'A date is seven numbers that only make sense together. A struct bundles them under one name, and you reach each part with a dot: now.hour. The & in getDateTime(&now) hands over the address of your variable, so the function can fill it in for you.' },
  code: `#include <Ds1302.h>

Ds1302 rtc(5, 7, 6);                  // RST, CLK, DAT

void setup() {
  Serial.begin(9600);
  rtc.init();

  if (rtc.isHalted()) {               // the clock was never set
    // year, month, day, hour, minute, second, weekday
    Ds1302::DateTime start = {26, 12, 29, 14, 30, 0, Ds1302::DOW_TUE};
    rtc.setDateTime(&start);
    Serial.println("Clock set");
  }
}

void printTwo(int number) {
  if (number < 10) Serial.print("0");
  Serial.print(number);
}

void loop() {
  Ds1302::DateTime now;
  rtc.getDateTime(&now);

  printTwo(now.hour);
  Serial.print(":");
  printTwo(now.minute);
  Serial.print(":");
  printTwo(now.second);
  Serial.print("   20");
  printTwo(now.year);
  Serial.print("-");
  printTwo(now.month);
  Serial.print("-");
  printTwo(now.day);
  Serial.println();
  delay(1000);
}`,
  walk: [['Ds1302::DateTime start', 'DateTime is a struct that belongs to the Ds1302 library. The :: means "from inside".'], ['rtc.getDateTime(&now);', '& passes the address, so the function writes into your variable.'], ['now.hour', 'One value out of the bundle.'], ['if (rtc.isHalted())', 'Only sets the time when the clock is stopped, so a reset does not wind it back.']],
  challenge: { text: 'Show 12-hour time with AM or PM.', hint: 'hour % 12 gives 0 to 11, and 0 should be shown as 12.', sol: [['printTwo(now.hour);', 'int h = now.hour % 12;\n  if (h == 0) h = 12;\n  printTwo(h);'], ['printTwo(now.second);', 'printTwo(now.second);\n  if (now.hour >= 12) Serial.print(" PM");\n  else Serial.print(" AM");']], check: P => /\d (AM|PM)/.test(P.ser) },
  quiz: { q: 'What does now.minute mean?', a: ['The part called minute inside the struct now', 'A function called minute', 'The current value of millis()'], ok: 0, why: 'A dot with no round brackets after it reads a value. With brackets it calls a function.' },
  trouble: [['The time is wrong by hours', 'It was set at the moment you wrote in the code, not the moment you uploaded. Set it a minute ahead.'], ['It forgets the time', 'The coin battery is flat or missing. It is usually a CR2032.']] },

{ id: 'relay', part: 'relay', title: 'Relay', make: 'A click that switches a separate circuit.',
  parts: [{ type: 'relay', id: 'rel' }],
  what: ['A relay is a switch moved by an electromagnet. The Uno powers the magnet, the magnet pulls a contact, and the contact controls something completely separate, like a lamp with its own battery.', 'Only use it with batteries or small adapters, 12 volts or less. The relay may say 250V on it, but wall power on a kit board with bare metal underneath can kill you. Do not do it.'],
  how: 'Three screw terminals: COM is the common one, NO is open until the relay clicks, NC is closed until it clicks. Put your lamp and battery between COM and NO.',
  cpp: { name: 'Toggling with !', text: 'A bool is either true or false. ! flips it. lampOn = !lampOn; turns a light switch around without you having to know which way it was. digitalWrite accepts it directly, since true counts as HIGH.' },
  code: `const int RELAY = 7;

bool lampOn = false;

void setup() {
  Serial.begin(9600);
  pinMode(RELAY, OUTPUT);
}

void loop() {
  lampOn = !lampOn;                 // flip it
  digitalWrite(RELAY, lampOn);

  if (lampOn) Serial.println("Lamp on");
  else Serial.println("Lamp off");
  delay(2000);
}`,
  walk: [['bool lampOn = false;', 'Global, so it is remembered between rounds.'], ['lampOn = !lampOn;', 'If it was true it becomes false, and the other way round.'], ['if (lampOn)', 'Short for if (lampOn == true).']],
  go: 'Press Run and listen for the click.',
  challenge: { text: 'Send 1 or 0 from the Serial box to switch the lamp by hand.', hint: 'if (Serial.available()) tells you something arrived. char c = Serial.read(); takes one character. Compare with \'1\' and \'0\'.', sol: [['lampOn = !lampOn;                 // flip it\n  digitalWrite(RELAY, lampOn);\n\n  if (lampOn) Serial.println("Lamp on");\n  else Serial.println("Lamp off");\n  delay(2000);', "if (Serial.available() > 0) {\n    char c = Serial.read();\n    if (c == '1') lampOn = true;\n    if (c == '0') lampOn = false;\n    digitalWrite(RELAY, lampOn);\n  }"]] },
  quiz: { q: 'You want the lamp to be on when the Uno has no power. Which terminal?', a: ['NC', 'NO', 'It is not possible'], ok: 0, why: 'NC means normally closed. With no power to the magnet, it stays connected.' },
  trouble: [['It works the wrong way round', 'Some boards switch on with LOW. Use digitalWrite(RELAY, !lampOn).'], ['It clicks but the lamp stays off', 'The lamp is on NC, or its own battery is not connected.']] },

{ id: 'water', part: 'water', title: 'Water level sensor', make: 'Empty, half or full, in words.',
  parts: [{ type: 'water', id: 'wa' }],
  what: ['The stripes on the red board are bare metal lines. Water joins them, and the more of the board is under water, the better it conducts.', 'Only the striped end goes in. Keep the pins and parts at the top dry.'],
  how: 'It gives a voltage on S that rises with the water. It is not a straight line and it depends on your water, so measure your own numbers at empty, half and full.',
  cpp: { name: 'Functions that return a value', text: 'The type in front of a function is the type of its answer. String describe(int level) takes a number and returns text. The program jumps into the function, and return brings the answer back to the exact spot where you called it.' },
  code: `const int WATER = A0;

void setup() {
  Serial.begin(9600);
}

String describe(int level) {
  if (level < 50) return "empty";
  if (level < 400) return "low";
  if (level < 600) return "half";
  return "full";
}

void loop() {
  int level = analogRead(WATER);
  Serial.print(level);
  Serial.print("  ");
  Serial.println(describe(level));
  delay(500);
}`,
  walk: [['String describe(int level)', 'Takes an int, gives back a String.'], ['if (level < 50) return "empty";', 'return ends the function, so no else is needed.'], ['Serial.println(describe(level));', 'The call is replaced by its answer, and that gets printed.']],
  go: 'Press Run, open Serial and raise the water.',
  challenge: { text: 'Print only when the word changes.', hint: 'Keep the last word in a global String and compare.', sol: [['const int WATER = A0;', 'const int WATER = A0;\nString last = "";'], ['Serial.print(level);\n  Serial.print("  ");\n  Serial.println(describe(level));\n  delay(500);', 'String now = describe(level);\n  if (now != last) {\n    Serial.println(now);\n    last = now;\n  }\n  delay(200);']] },
  quiz: { q: 'What does void in front of a function mean?', a: ['It gives no answer back', 'It takes no parameters', 'It is empty'], ok: 0, why: 'void is the return type for "nothing". The parameters are a separate matter.' },
  trouble: [['The stripes turn green or black', 'Constant power in water eats the metal. Power + from a digital pin and switch it on only while you read.'], ['It never goes back to 0', 'Wipe it dry. A few drops are enough to conduct.']] },

{ id: 'sound', part: 'sound', title: 'Sound sensor', make: 'Clap once for on, clap again for off.',
  parts: [{ type: 'sound', id: 'snd' }],
  what: ['A small microphone with two outputs. AO follows the sound wave itself. DO simply goes HIGH when it is louder than a limit, which you set with the small screw.'],
  how: 'One reading of AO says very little, since the wave goes up and down thousands of times a second. So we watch it for 50 milliseconds and measure the distance between the highest and the lowest point. That is the loudness.',
  cpp: { name: 'Finding the highest and lowest', text: 'Start with the worst possible guesses: highest at 0 and lowest at 1023. Then compare every new value and keep the better one. max(a, b) gives the larger of two, min(a, b) the smaller. You will use this pattern in every language you learn.' },
  code: `const int MIC = A0;
const int LED = 13;
const int CLAP = 400;              // loudness that counts as a clap

bool lightOn = false;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

int loudness() {
  int highest = 0;
  int lowest = 1023;
  unsigned long start = millis();

  while (millis() - start < 50) {  // listen for 50 ms
    int sample = analogRead(MIC);
    highest = max(highest, sample);
    lowest = min(lowest, sample);
  }
  return highest - lowest;
}

void loop() {
  int level = loudness();

  if (level > CLAP) {
    lightOn = !lightOn;
    digitalWrite(LED, lightOn);
    Serial.print("Clap! ");
    Serial.println(level);
    delay(300);                    // ignore the echo
  }
}`,
  walk: [['while (millis() - start < 50)', 'Keeps sampling until 50 ms have passed.'], ['highest = max(highest, sample);', 'Keeps whichever is bigger.'], ['return highest - lowest;', 'The size of the wave. Quiet rooms give a small number.']],
  go: 'Press Run, then press Clap under the 3D view. Watch the small L light on the Uno.',
  challenge: { text: 'React only to two claps within half a second.', hint: 'Save millis() at each clap. If the last one was less than 600 ms ago, it is a double clap.', sol: [['bool lightOn = false;', 'bool lightOn = false;\nunsigned long lastClap = 0;'], ['lightOn = !lightOn;\n    digitalWrite(LED, lightOn);', 'if (millis() - lastClap < 700) {\n      lightOn = !lightOn;\n      digitalWrite(LED, lightOn);\n    }\n    lastClap = millis();'], ['delay(300);                    // ignore the echo', 'delay(150);                    // ignore the echo']] },
  quiz: { q: 'Why does lowest start at 1023?', a: ['So the very first sample is always lower and replaces it', 'Because the microphone rests at 1023', 'To save memory'], ok: 0, why: 'If it started at 0, nothing could ever be lower and the answer would be wrong.' },
  trouble: [['The level hardly changes', 'These cheap microphones are weak. Clap close to it and lower CLAP.'], ['DO is always on', 'Turn the small screw until its light just goes out in a quiet room.']] },

{ id: 'distance', part: 'sonar', title: 'Distance sensor', make: 'A tape measure made of sound.', extra: 'Not in every kit. If yours has none, it is a cheap and very useful extra.',
  parts: [{ type: 'sonar', id: 'us' }],
  what: ['The HC-SR04 has two metal eyes. One shouts, at a pitch too high for you to hear. The other listens for the echo. It works from about 2 cm to 4 metres.'],
  how: 'Hold Trig HIGH for 10 microseconds to make it shout. Then Echo stays HIGH for as long as the sound was travelling. Sound covers 0.0343 cm per microsecond, and it went there and back, so divide by 2.',
  cpp: { name: 'long, and putting it all in one function', text: 'Echo times pass 30000 microseconds, close to the limit of int. long holds about two billion. Notice the shape of readDistance(): it hides all the messy timing and returns one clean number. loop() does not care how it works. That is what good functions are for.' },
  code: `const int TRIG = 9;
const int ECHO = 10;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

float readDistance() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  long time = pulseIn(ECHO, HIGH, 30000);   // wait at most 30 ms
  if (time == 0) return -1;                 // no echo came back
  return time * 0.0343 / 2;
}

void loop() {
  float cm = readDistance();

  if (cm < 0) {
    Serial.println("Nothing in range");
  } else {
    Serial.print(cm, 1);
    Serial.println(" cm");
  }
  delay(200);
}`,
  walk: [['delayMicroseconds(10);', 'A microsecond is a thousandth of a millisecond.'], ['pulseIn(ECHO, HIGH, 30000)', 'Measures how long the pin stays HIGH. Gives 0 if nothing comes within 30 ms.'], ['if (time == 0) return -1;', '-1 is never a real distance, so we use it as a signal for "no answer".']],
  go: 'Press Run, open Serial and move the Distance slider.',
  challenge: { text: 'Light pin 13 when something is closer than 20 cm.', hint: 'Remember that -1 is also less than 20. Check both ends.', sol: [['pinMode(ECHO, INPUT);', 'pinMode(ECHO, INPUT);\n  pinMode(13, OUTPUT);'], ['float cm = readDistance();', 'float cm = readDistance();\n  digitalWrite(13, cm > 0 && cm < 20);']], check: P => { const d = P.s.us.s.cm; if (P.hold('a', d < 19 && P.R.level(13) > .9)) P.m.a = 1; if (P.hold('b', d > 25 && P.R.pins[13].mode === 1 && P.R.level(13) < .1)) P.m.b = 1; return P.m.a && P.m.b; } },
  quiz: { q: 'Why divide by 2?', a: ['The sound travels to the object and back', 'There are two eyes', 'To turn it into centimetres'], ok: 0, why: 'The time covers both trips, but you want the length of one.' },
  trouble: [['Always "Nothing in range"', 'Trig and Echo are swapped, or Vcc is not on 5V.'], ['Soft things are hard to see', 'Cloth and foam swallow sound. Test with a book or a wall.']] },
];
