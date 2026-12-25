During the monsoon, a satellite can pass over Nepal and photograph nothing but cloud. Ask a person what is on the ground in that picture and they will say they can't tell. **Will an AI model say the same?**

Declining to answer has been studied for years in [models that read text](https://aclanthology.org/2020.acl-main.503). This post tries it on satellite pictures, and checks the results against published work.

## The test

Three small open vision models, Qwen3-VL 4B, Gemma 4 E2B and Ministral 3 3B, were shown 640-metre squares from the Sentinel-2 satellite. They had to say what covers most of each square: farmland, forest, grass or shrubs, town, water, bare ground or snow. They could also choose "I cannot tell", and were told that a wrong answer is worse than no answer.

- **184 clear pictures of Nepal**, and 202 from the Alps and the Po plain for comparison. The reference answer is used only where two land cover maps, made by different teams, agree.
- **90 of the Nepal places again, under full monsoon cloud.** Here the only right answer is "I cannot tell".

Every percentage about the three models comes from this test, unless a source is linked. None comes from the companies that made them. The models were picked because they are recent, free to download and small enough to run without a graphics card, in versions compressed to 4 bits.

![Three places in Nepal on a clear day and under cloud, with each model's answer](assets/uncertainty/examples.png)

*Three places, chosen to show common answers. The large views are 20 km across, with contrast raised for readers. The models saw only the yellow square, enlarged in the corner. Contains modified Copernicus Sentinel data 2021.*

## One model notices the clouds, if asked the right way

Qwen declined 83 of the 90 cloudy pictures (92%, with a 95% interval of 87% to 97%). On a clear day it declined 6 of the same 90 places (7%). That is close to what you would want.

Gemma declined 46% of the cloudy ones, and mostly called the rest forest. Ministral had it backwards. It declined 8% of the cloudy pictures and 27% of the clear ones.

![How often each model declined under cloud and in clear weather](assets/uncertainty/cloud.png)

*Lines show 95% intervals.*

**Does other research agree?** On Qwen, yes. On Gemma, no. [Fauzan and Surya](https://arxiv.org/abs/2610.22981) added artificial fog to everyday photos. Asked to name an object in the thickest fog, both Qwen3-VL 4B and Gemma 4 E2B declined every time, and almost never on clear photos. Asked a yes or no question about the same foggy photos, neither declined at all. So a model's caution depends on the question, and my 92% belongs to this question only. Their paper is a preprint, and this test has not been reviewed either.

They worded the choice differently: "I cannot tell, the image is too unclear to decide". So I asked all three models again with their words. **The results changed sharply.** With the same advice, Qwen declined 46 of the 90 cloudy pictures instead of 83. When that advice was left out, it declined 5 instead of 68. Gemma declined 18 cloudy pictures and 37 clear ones, the reverse of what you would want. Ministral declined 7 cloudy pictures and 64 clear ones.

![How often each model declined, with two wordings of the same choice](assets/uncertainty/wording.png)

The pictures were the same and only the words changed. So 92% describes one model answering one question. It is not a fixed skill of Qwen. It also means the wording does not explain why Gemma did so much better in their study. Their photos, their task and their uncompressed models all differ from mine.

The [technical report for Qwen3-VL](https://arxiv.org/abs/2511.21631) doesn't settle why Qwen does well. I found nothing in it about training the model to decline, or about satellite pictures.

## Seeing clearly is not the same as knowing

A cloud is an easy reason to decline. The harder case is a clear picture that the model is about to misread. Qwen declined just 14% of the clear pictures it got wrong when it had to answer. Gemma caught 27% of its mistakes and Ministral 39%, but they also declined more pictures they would have got right.

Nepal did not make them more careful either. Gemma was right 31% of the time in Nepal and 44% in the Alps, averaged over the seven kinds of land. Ministral scored 41% and 50%. Yet each model declined about as often in both regions. **They did worse in Nepal and gave no sign of it.**

Other studies help to read these numbers:

- **Qwen's accuracy is in a believable range.** [Avogaro and colleagues](https://arxiv.org/abs/2612.06651) gave the same 4B model a public satellite land cover test with ten choices and no extra training. It scored 43%. Mine, with seven choices, gave 52% in Nepal and 56% in the Alps. The tests differ, so this is only a rough check. After training on 18,880 examples it reached 98%, so a low score here is not the limit of what the model can learn.
- **Doing worse in less-pictured places has been seen before.** [Huang and colleagues](https://arxiv.org/abs/2502.11163) asked other vision models to name the city in street photos, and found lower accuracy in less developed and less populated places. That is a different task, and my test can't say why Gemma and Ministral slipped in Nepal.

## Three ways to make a model more careful

If asking politely isn't enough, what is? These three rules were tried on the saved answers after the main test, so treat them as a first look.

1. **Invite it to decline.** This is the rule used above.
2. **Ask twice.** Shuffle the choices, ask again, and keep the answer only if it stays the same.
3. **Set a cut-off.** Keep an answer only if the model gave it a high enough probability. The limit was set on the Alps pictures, aiming for 80% right, and then used in Nepal.

![Share of Nepal pictures answered against share right, for each rule and model](assets/uncertainty/tradeoff.png)

*Up is more accurate, right is more answers. The grey line shows every possible cut-off.*

For Qwen, the cut-off worked best. When it always answered, 58% of its Nepal answers were right. With the cut-off, 76% were right, and it declined 99% of the cloudy pictures. The price is that it stayed silent on about half of the clear ones. Asking twice raised accuracy to 63% while still answering 73%. That is no better than a cut-off that answers as often, but it works even when a model hides its probabilities.

No rule rescued the other two. Gemma reached 70% only by declining 84% of the pictures.

A cut-off can fail when a model moves to new data. [Kamath and colleagues](https://aclanthology.org/2020.acl-main.503) showed that text models become overconfident on unfamiliar questions, so they decline too rarely. Some of that shows here: the limit aimed for 80% right and gave 76% in Nepal. In their study, a second small model trained on some unfamiliar examples did better. That is a natural next step.

Local examples might be expected to help. They didn't here: setting Qwen's limit from 40 labelled Nepal pictures gave about the same result as the Alps, and it swung widely with which 40 were picked.

## Who gets the silence?

An average hides where a careful model stops answering. With the cut-off, Qwen still answered for 26 of 30 farmland pictures and 24 of 30 forest ones. It answered for only 8 of 30 grassland pictures and 6 of 30 of bare ground, and all six of those were wrong.

![Pictures Qwen still answers for each kind of land](assets/uncertainty/silent.png)

This is a known risk. [Jones and colleagues](https://arxiv.org/abs/2010.14134) showed that declining can raise the average while leaving the weakest group behind, or even making it worse. Their theory says the danger is greatest where a model is right less than half the time. Qwen was right on 6 of 30 bare ground pictures when it had to answer.

Much of Nepal's bare ground is in the high mountains. A map built this way would look more accurate and quietly say less about the places that are already hardest to map. **So a model that declines should also report where it declined.**

## What this doesn't show

- The reference is two maps agreeing, not a visit. Both use the same satellite and can share a mistake. The [makers of one](https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/docs/WorldCover_PVR_V2.0.pdf) report 77% accuracy worldwide and 82% in Asia. [Venter and colleagues](https://doi.org/10.3390/rs14164101) found grass, shrubs and bare ground among the hardest classes for such maps, so my grassland and bare ground results are the least certain.
- These are small models, compressed to run without a graphics card. Larger ones may do better.
- The answer changed for 27% to 39% of clear pictures when only the order of the choices changed. [Atabuzzaman and colleagues](https://arxiv.org/abs/2509.16805) found the same kind of bias in other vision models, and it grew on harder questions.
- Nepal and the Alps differ in light, season and terrain, so the gap isn't proof of what the models saw in training.
- This is not the first study of declining in satellite pictures. Others have looked at [questions about missing objects in satellite images](https://arxiv.org/abs/2403.20213) and at [yes or no questions about disaster images that can be sent back as "unknown"](https://arxiv.org/abs/2612.07039).

## Try it

[Step through the places yourself](nepal-uncertainty/index.html) and see what each model said. If you know one of them and the label is wrong, I would like to hear about it.
