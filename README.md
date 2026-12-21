# Railway Operating Plan Creator

I built this to show how a train moves through a yard. Draw your tracks, place the cars and animate each move. The editor and all exports are free. Everything runs in your browser without an account or installation.

**[Open the editor](https://orgonag.github.io/railway-operating-plan-creator/)**

On a fresh plan, choose **Try moving example** to watch a locomotive take three loaded cars onto a siding. Drag the slider to see how the cars follow the turnout. You can edit the example or use **Undo** to go back.

![A locomotive and three loaded cars moving from the main track to the mill siding. The dashed line shows their route.](docs/images/03-create-movement.png)

## Make your first moving diagram

1. **Draw the yard.** Drag across the grid or choose **With siding** for a ready-made layout.
2. **Place a train.** Choose **+ Next step**, then **Add locomotive + 3 cars**. You can also drag individual cars and locomotives onto the tracks.
3. **Show a move.** Choose **+ Next step** again, then **Select all**. Drag the locomotive onto the siding, or choose **Set destination** and tap where the circled unit should stop.
4. **Watch it.** Choose **Preview step** to check the move. Add another step to reverse or move other cars. **Play plan** runs the whole sequence.

**Leaving cars on a siding?** On a new step, drag a box around the locomotive and only the cars you want to take away. Move them clear. The cars you left behind are now a separate group. To pick them up, bring the locomotive back, add another step, select the locomotive and Shift-click the parked group. **Shift-double-click** adds just one car.

**Download** saves a copy you can edit later. To share the animation, choose **Export → Animated HTML** for offline playback, or **Video** where supported. PDF, PowerPoint and still images are also available.

See the [illustrated user guide](docs/user-guide.md) or choose **Help** in the editor.

## A quick disclaimer

This is a visual tool only. It isn't engineering advice or a check of track capacity, clearances or safety. Verify your plan with qualified people and follow the applicable railway rules before using it.

---

Built by **Orgo Nag**. Found a bug or have an idea? [Open an issue](https://github.com/orgonag/railway-operating-plan-creator/issues) or reach out to me on LinkedIn.

[Apache 2.0 licence](LICENSE) · [Development guide](docs/user-guide.md#development) · [Architecture](docs/architecture.md)
