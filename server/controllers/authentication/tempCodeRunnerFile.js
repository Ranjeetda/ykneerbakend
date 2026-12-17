const referral = await ReferralModel.findOne({
        referralCode: referralCode,
        referrals: {
          $gt:0
        }
      })