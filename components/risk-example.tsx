export default function RiskExample() {
  return (
    <div className="risk-example-simple">
      <h3>The 1% rule in plain words</h3>
      <p>
        Your account has <b>$10,000</b>. One percent is <b>$100</b>. This is
        your planned loss budget, not the amount you spend buying BTC. It is a
        guideline you can choose, not a guarantee of safety.
      </p>
      <div className="risk-diagram">
        <div>
          <span>BUY BTC AT</span>
          <b>$50,000</b>
        </div>
        <div>
          <span>STOP-LOSS AT</span>
          <b>$49,000</b>
        </div>
        <div>
          <span>BTC AMOUNT</span>
          <b>0.1 BTC</b>
        </div>
      </div>
      <p>
        The stop is $1,000 below entry for one whole BTC. You hold 0.1 BTC, so
        the price loss is about <b>$100</b>. Your trade is worth $5,000. This
        example leaves out costs.
      </p>
      <p>
        At 10× leverage, the same trade would need about $500 set aside. Its
        price risk stays $100. Leverage alone does not tell you your account
        risk.
      </p>
      <small>
        The game risk buttons include estimated trading costs, so the calculated
        amount can be smaller. A price jump can make the actual loss larger.
      </small>
    </div>
  );
}
