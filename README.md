# Railway Operating Plan Creator

**[Open the free editor](https://orgonag.github.io/railway-operating-plan-creator/)** · [First diagram](#make-your-first-moving-diagram) · [Save and share](#save-or-share-your-plan) · [Quick fixes](#quick-fixes)

Draw a railway, move cars between tracks and play the result as an animation. **The editor and all exports are free.** There’s nothing to install and no account to create.

## Start here

Already have a drawing? Choose **Download** to keep a copy before choosing **New** or **Open**.

- **Watch a quick demo.** On a blank plan, choose **Try moving example**. Choose **Undo** when the train stops to return to a blank plan.
- **Try the finished plan.** Open the [six-step example](docs/examples/first-plan.slides.json) on GitHub and click the download arrow above the file. In the editor, choose **Skip guide** if prompted, then **Open**. Select `first-plan.slides.json` and choose **Play plan**.
- **Build it yourself.** Start with a blank plan and follow the steps below.

## Make your first moving diagram

You’ll move a red locomotive and three yellow cars from the main track onto a shorter side track called a *siding*.

### Step 1 · Choose the tracks

If the quick start guide is open, choose **Draw tracks**. Then choose **With siding**. The siding branches off above the main track.

### Step 2 · Place the train

Choose **+ Next step**, then **Add locomotive + 3 cars**. The train appears on the left.

### Step 3 · Move the train

1. Choose **+ Next step**, then **Select all**.
2. Choose **Set destination**. A circle marks the locomotive.
3. Click or tap halfway along the flat part of the upper track. Leave room on the right for the next move.
4. Choose **Preview step**. Watch all three cars follow the locomotive onto the siding.

![The train halfway through Step 3. The dashed line shows the route from the main track to the siding.](docs/images/first-move.png)

**Use one step per move.** Each step starts where the last one ended. Add a step to change direction or move a different group of cars.

## Leave two cars behind and pick them up again

### Step 4 · Leave two cars on the siding

Choose **+ Next step**. Start on empty grid space and drag a box around the locomotive and the car closest to it. Look for **2 selected** and the two white outlines shown below.

![The white outlines show which two vehicles will move. The two cars on the left will stay parked.](docs/images/select-two.png)

Drag the locomotive towards the right end of the siding. The two cars on the left stay parked.

### Step 5 · Go back for the parked cars

Choose **+ Next step**. Draw a box around the same two vehicles. Drag them left until the yellow car sits beside the parked pair. Leave a small gap between cars.

### Step 6 · Bring all three cars back to the main track

Choose **+ Next step**, then **Select all**. Drag the locomotive back to its starting spot on the main track. Leave room for all three cars behind it. Choose **Play plan** to watch all six steps.

> **Select all** includes parked cars on every track. On a larger layout, click the locomotive, then hold **Shift** and click each group you want to pick up. To add just one car, hold **Shift** and double-click it.

## Draw your own yard

Choose **Download** to keep your first plan. Then choose **New** → **Draw tracks**.

- **Track** draws a line. Drag across the grid or click once at each end.
- **Turnout** adds a branch. Pick a direction, then click the point on the track where the branch should start. Use **Track** to extend it.
- **Text** adds labels such as *Main track* or *Warehouse*.
- When the tracks are ready, choose **+ Next step**. Drag a **Locomotive**, **Loaded car** or **Empty car** onto a track. Select a car and use **+** or **−** to change the size of its group.

## Save or share your plan

The editor saves your work in the current browser. Use **Download** to keep a separate copy or move your plan to another computer.

| I want to… | What to choose |
| --- | --- |
| Edit my plan later | **Download**, then **Open** the saved `.slides.json` file when you return. |
| Send someone a moving diagram | **Export → Animated HTML**. They can open the file in a browser and choose **Autoplay**, even offline. |
| Make a video | **Export → Video**, if available. Keep the tab visible while it records. |
| Print the steps | **Export → PDF**. Each step gets its own page. |

## Quick fixes

- **The train is out of view.** Choose **Whole plan** to see every track and car.
- **I can’t edit after using the slider.** Move the slider back to 100%.
- **The train took the wrong route.** Choose **Clear movement** to try the latest move again, or **Edit path** to guide the train through specific points.
- **I need to change an earlier step.** Select it, then choose **Revise this step**. Check any later steps marked **Review needed** before you export.

Choose **Help** to replay the quick start guide. The [illustrated guide](docs/user-guide.md) covers the rest of the controls.

This tool illustrates train movements. It can’t check whether cars fit or whether a move is safe. Have qualified railway staff review any plan for real operations.

---

[Report a problem](https://github.com/orgonag/railway-operating-plan-creator/issues) · [Apache 2.0 licence](LICENSE)

Built by [Orgo Nag](https://orgonag.com/) · [Axentra Data](https://axentradata.com/)
