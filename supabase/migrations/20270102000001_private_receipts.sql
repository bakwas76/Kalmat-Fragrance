-- Run only AFTER the new website (signed receipt links) is live, or the admin panel cannot show receipts.
update storage.buckets set public = false where id = 'payment-receipts';
