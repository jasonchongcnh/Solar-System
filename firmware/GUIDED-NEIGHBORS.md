# Pair adjacent IR nodes

1. Check [wiring and electrical precautions](IR.md). Connect the gateway and verify that both nodes show live Y0–Y5 signals in **Base Station → IR monitor**.
2. Separate the two target edges. Confirm that both channels show 0.
3. Open **Device Management → Pair neighbors** and select **Start pairing**.
4. Align only the two target edges. Both channels must change to 1 and remain stable for 1.5 seconds. Additional changes or missing reports invalidate the attempt.
5. Check both physical module IDs and Y channel numbers before selecting **Confirm pairing**. Cancel and retry if they disagree.

Pairings are saved in the current browser. Reconfirm after a reload, disconnect or loss of IR. Use Forget to remove an obsolete pairing. Steady light carries no node ID. Reflections or sunlight can trigger a receiver.
