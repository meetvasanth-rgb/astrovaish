import {readFile,writeFile} from 'node:fs/promises';
import {translateKundliDocument} from '../kundli-document-translation.mjs';

const [source,destination] = process.argv.slice(2);
if (!source || !destination) {
  console.error('Usage: node --env-file=.env scripts/translate-kundli-document.mjs english.pdf tamil.pdf');
  process.exitCode=1;
} else {
  try {
    let previous;
    const translated=await translateKundliDocument(await readFile(source),{
      onStage(stage){
        if (stage!==previous)console.log(stage);
        previous=stage;
      }
    });
    await writeFile(destination,translated,{flag:'wx',mode:0o600});
    console.log('Tamil PDF saved.');
  } catch (error) {
    console.error(error.message);
    process.exitCode=1;
  }
}
