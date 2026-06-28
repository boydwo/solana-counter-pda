import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { assert } from "chai";

describe("pda_counter", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.PdaCounter as Program;

  // PDA do contador: derivado de [b"counter", authority]
  const [counterPda] = anchor.web3.PublicKey.findProgramAddressSync(
    [Buffer.from("counter"), provider.wallet.publicKey.toBuffer()],
    program.programId
  );

  it("cria o contador (initialize) com count = 0", async () => {
    await program.methods
      .initialize()
      .accounts({
        counter: counterPda,
        authority: provider.wallet.publicKey,
      })
      .rpc();

    const conta = await program.account.counter.fetch(counterPda);
    assert.strictEqual(conta.count.toNumber(), 0);
    assert.ok(conta.authority.equals(provider.wallet.publicKey));
  });

  it("incrementa o contador para 1", async () => {
    await program.methods
      .increment()
      .accounts({
        counter: counterPda,
        authority: provider.wallet.publicKey,
      })
      .rpc();

    const conta = await program.account.counter.fetch(counterPda);
    assert.strictEqual(conta.count.toNumber(), 1);
  });
});
