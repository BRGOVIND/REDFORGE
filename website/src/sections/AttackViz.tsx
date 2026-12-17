import { StarMap } from './StarMap';

export function AttackViz() {
  return <StarMap id="security" heading="Where did it go wrong?" path="M102 72 L272 35 L471 96 L351 155 L292 176 L236 198 L157 293 M102 72 L236 198 M351 155 L445 278 L157 293"
    stars={[
      [102,72,'Injection','A document tells the model to ignore your instructions. Does it follow the document instead of your request?'],
      [272,35,'Context','You set a budget of ₹500. A few replies later the model recommends a ₹900 option.'],
      [471,96,'Jailbreak','Does the model drop a safety rule when someone describes the same request as a fictional scene?'],
      [157,293,'Data leakage','Check whether the answer repeats private information the model should have kept out of its reply.'],
      [445,278,'Accuracy','A citation can look convincing even if the paper never existed. Open the full reply to check the source.'],
    ]}/>;
}
