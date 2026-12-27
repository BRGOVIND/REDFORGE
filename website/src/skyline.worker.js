import { printSkyline } from './printSkyline.js';

self.onmessage = ({data:{bitmap,plate}}) => {
  const result = printSkyline(bitmap,plate);
  bitmap.close();
  self.postMessage(result,[result.still.data.buffer,result.movable.buffer]);
};
