<?php
/**
 * Removes the plugin option when the plugin is deleted from WordPress.
 * Settings are not removed on deactivation.
 *
 * @package a11y_widget
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

delete_option( 'a11y_widget_options' );

if ( is_multisite() ) {
	$sites = get_sites( array( 'fields' => 'ids' ) );
	foreach ( $sites as $site_id ) {
		switch_to_blog( (int) $site_id );
		delete_option( 'a11y_widget_options' );
		restore_current_blog();
	}
}
