package com.factory.passportkit;

public final class BannerPolicyTest {
    public static void main(String[] args) {
        for (int stage=0; stage<4; stage++) {
            assert BannerPolicy.eligible(stage,false,false);
            assert !BannerPolicy.eligible(stage,true,false);
            assert !BannerPolicy.eligible(stage,false,true);
        }
        assert !BannerPolicy.eligible(-1,false,false);
        assert !BannerPolicy.eligible(4,false,false);
        BannerPolicy policy = new BannerPolicy();
        long now = 100;
        for (int delay : new int[]{60,120,240,300,300}) {
            policy.fail(now);
            assert policy.remaining(now) == delay*1000L;
            now += delay*1000L;
            assert policy.remaining(now-1) == 1;
            assert policy.remaining(now) == 0;
        }
        policy.reset();
        policy.fail(now);
        assert policy.remaining(now) == 60000;
        policy.reset();
        assert policy.remaining(now) == 0;
        System.out.println("All four steps, exclusions and retry timing passed");
    }
}
