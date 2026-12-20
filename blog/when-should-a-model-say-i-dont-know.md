*DRAFT, written as a starting point. Edit it into your own words, then set `"draft": false` in posts.json to publish it.*

Most evaluations of large language models report one number: the share of questions the model answers correctly. That number matters, but it hides a second question that matters just as much when people rely on the answers. **Does the model know when it is likely to be wrong?**

## Accuracy is not the same as reliability

Imagine two models that both score 80% on a benchmark. The first is equally confident about every answer, right or wrong. The second is confident on the answers it gets right and hesitant on most of the ones it gets wrong. On the leaderboard they tie. In practice, only the second one tells you when to double-check.

This is the idea behind **calibration**: when a well-calibrated model says it is 70% sure, it should be right about 70% of the time.

## Abstention: answering less, but better

Once a model has a useful sense of its own uncertainty, it can **abstain**, declining to answer when its confidence is low. That trades coverage for accuracy:

- **Coverage** is the share of questions the model chooses to answer.
- **Selective accuracy** is how often it is right on the questions it does answer.

Plotting one against the other gives a risk–coverage curve, which says far more than a single accuracy score.

## What I want to measure

A few questions guide my work:

1. Do confidence scores stay calibrated on questions unlike the training data?
2. When several models check each other, which errors do they catch, and which do they all share?
3. How should high-stakes settings, such as medicine, set the threshold for abstaining?

I will write more about each of these as results come in.
