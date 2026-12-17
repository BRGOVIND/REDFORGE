import { StarMap } from './StarMap';

export function Pipeline() {
  return <StarMap id="how" heading="From model to report." path="M78 73 L163 89 L235 146 L317 171 L368 263 L496 228 L524 126 L317 171"
    stars={[
      [78,73,'Discover','Check the memory a model needs or start with one you already have in Ollama.'],
      [163,89,'Datasets','Import your examples, check for duplicates and set some aside for testing.'],
      [235,146,'Train','Try experimental fine-tuning with LoRA or QLoRA. Check whether the run is simulated before using the results.'],
      [317,171,'Benchmark','Run the same tasks on two models. Compare the time to reply and the quality of their answers.'],
      [368,263,'Evaluate','Pick a test profile. RedForge estimates the time and memory needed before you start.'],
      [496,228,'Inspect','Read the prompt, the answer and the verdict together to see what went wrong.'],
      [524,126,'Export','Save the findings as a PDF to share or as JSON to compare with your next run.'],
    ]}/>;
}
