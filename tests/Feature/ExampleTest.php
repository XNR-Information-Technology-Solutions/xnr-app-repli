<?php

test('home route renders landing page', function () {
    $response = $this->get(route('home'));

    $response->assertOk();
});
