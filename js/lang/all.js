// Every language at once, for the background: Chrome does not let it load a file later.

import { speak, teach } from '../lang.js';
import de from './de.js';
import en from './en.js';
import es from './es.js';
import fr from './fr.js';
import it from './it.js';
import pt from './pt.js';

for (const [code, sentences] of Object.entries({ de, en, es, fr, it, pt })) teach(code, sentences);
speak();
