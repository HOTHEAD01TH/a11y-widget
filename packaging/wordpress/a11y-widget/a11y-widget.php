<?php
/**
 * Plugin Name:       a11y widget
 * Description:       Adds an open-source floating accessibility toolbar with text, colour, motion, reading, navigation and speech controls. Bundled locally; no tracking.
 * Version:           1.0.0
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * Author:            a11y-widget contributors
 * License:           MIT
 * License URI:       https://opensource.org/licenses/MIT
 * Text Domain:       a11y-widget
 *
 * @package a11y_widget
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'A11Y_WIDGET_VERSION', '1.0.0' );
define( 'A11Y_WIDGET_FILE', __FILE__ );
define( 'A11Y_WIDGET_URL', plugin_dir_url( __FILE__ ) );
define( 'A11Y_WIDGET_DIR', plugin_dir_path( __FILE__ ) );

/**
 * Default settings.
 *
 * @return array<string, mixed>
 */
function a11y_widget_defaults() {
	return array(
		'position'       => 'bottom-right',
		'primary'        => '#08613f',
		'lang'           => 'auto',
		'default_profile' => '',
		'post_types'     => array( 'post', 'page' ),
		'excluded_paths' => "/checkout\n/cart",
		'hide_mobile'    => 0,
	);
}

/**
 * Stored settings merged over defaults.
 *
 * @return array<string, mixed>
 */
function a11y_widget_options() {
	$stored = get_option( 'a11y_widget_options', array() );
	if ( ! is_array( $stored ) ) {
		$stored = array();
	}
	return wp_parse_args( $stored, a11y_widget_defaults() );
}

/**
 * Languages supported by the widget bundle.
 *
 * @return array<string, string>
 */
function a11y_widget_languages() {
	return array(
		'auto' => 'Automatic (page language)',
		'en'   => 'English',
		'es'   => 'Español',
		'fr'   => 'Français',
		'de'   => 'Deutsch',
		'hi'   => 'हिन्दी',
		'ar'   => 'العربية',
		'pt'   => 'Português',
		'zh'   => '中文',
		'ja'   => '日本語',
		'ru'   => 'Русский',
		'bg'   => 'Български',
		'hr'   => 'Hrvatski',
		'cs'   => 'Čeština',
		'da'   => 'Dansk',
		'nl'   => 'Nederlands',
		'et'   => 'Eesti',
		'fi'   => 'Suomi',
		'el'   => 'Ελληνικά',
		'hu'   => 'Magyar',
		'ga'   => 'Gaeilge',
		'it'   => 'Italiano',
		'lv'   => 'Latviešu',
		'lt'   => 'Lietuvių',
		'mt'   => 'Malti',
		'no'   => 'Norsk',
		'pl'   => 'Polski',
		'ro'   => 'Română',
		'sk'   => 'Slovenčina',
		'sl'   => 'Slovenščina',
		'sv'   => 'Svenska',
	);
}

/**
 * Built-in profile ids and labels.
 *
 * @return array<string, string>
 */
function a11y_widget_profiles() {
	return array(
		''           => 'No default profile',
		'blind'      => 'Blind / screen reader',
		'lowVision'  => 'Low vision',
		'colourBlind' => 'Colour-blind',
		'dyslexia'   => 'Dyslexia',
		'adhd'       => 'ADHD',
		'epilepsy'   => 'Epilepsy-safe',
		'motor'      => 'Motor impairment',
		'cognitive'  => 'Cognitive and learning',
		'elderly'    => 'Older users',
	);
}

add_action(
	'admin_menu',
	static function () {
		add_options_page(
			'A11y widget',
			'A11y widget',
			'manage_options',
			'a11y-widget',
			'a11y_widget_render_settings'
		);
	}
);

add_filter(
	'plugin_action_links_' . plugin_basename( A11Y_WIDGET_FILE ),
	static function ( $links ) {
		$url = admin_url( 'options-general.php?page=a11y-widget' );
		array_unshift( $links, '<a href="' . esc_url( $url ) . '">Settings</a>' );
		return $links;
	}
);

add_action(
	'admin_init',
	static function () {
		register_setting(
			'a11y_widget',
			'a11y_widget_options',
			array(
				'type'              => 'array',
				'sanitize_callback' => 'a11y_widget_sanitize',
				'default'           => a11y_widget_defaults(),
			)
		);
	}
);

/**
 * Sanitise every setting. Unknown values fall back to safe defaults.
 *
 * @param mixed $input Raw form values.
 * @return array<string, mixed>
 */
function a11y_widget_sanitize( $input ) {
	$defaults = a11y_widget_defaults();
	$input    = is_array( $input ) ? $input : array();
	$out      = $defaults;

	$positions = array( 'bottom-right', 'bottom-left' );
	$position  = isset( $input['position'] ) ? sanitize_key( $input['position'] ) : '';
	$out['position'] = in_array( $position, $positions, true ) ? $position : $defaults['position'];

	$primary = isset( $input['primary'] ) ? sanitize_hex_color( $input['primary'] ) : '';
	$out['primary'] = $primary ? $primary : $defaults['primary'];

	$lang       = isset( $input['lang'] ) ? sanitize_key( $input['lang'] ) : 'auto';
	$languages  = a11y_widget_languages();
	$out['lang'] = array_key_exists( $lang, $languages ) ? $lang : 'auto';

	$profile    = isset( $input['default_profile'] ) ? sanitize_text_field( wp_unslash( $input['default_profile'] ) ) : '';
	$profiles   = a11y_widget_profiles();
	$out['default_profile'] = array_key_exists( $profile, $profiles ) ? $profile : '';

	$public_types = get_post_types( array( 'public' => true ), 'names' );
	unset( $public_types['attachment'] );
	$selected = array();
	if ( isset( $input['post_types'] ) && is_array( $input['post_types'] ) ) {
		foreach ( $input['post_types'] as $type ) {
			$type = sanitize_key( $type );
			if ( in_array( $type, $public_types, true ) ) {
				$selected[] = $type;
			}
		}
	}
	$out['post_types'] = array_values( array_unique( $selected ) );

	$paths = array();
	if ( isset( $input['excluded_paths'] ) ) {
		$lines = preg_split( '/\r\n|\r|\n/', (string) $input['excluded_paths'] );
		foreach ( (array) $lines as $line ) {
			$line = trim( sanitize_text_field( $line ) );
			if ( '' === $line ) {
				continue;
			}
			if ( '/' !== $line[0] ) {
				$line = '/' . $line;
			}
			$paths[] = $line;
		}
	}
	$out['excluded_paths'] = implode( "\n", array_unique( $paths ) );
	$out['hide_mobile']    = empty( $input['hide_mobile'] ) ? 0 : 1;

	return $out;
}

/**
 * Settings screen.
 */
function a11y_widget_render_settings() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$options    = a11y_widget_options();
	$languages  = a11y_widget_languages();
	$profiles   = a11y_widget_profiles();
	$post_types = get_post_types( array( 'public' => true ), 'objects' );
	unset( $post_types['attachment'] );
	?>
	<div class="wrap">
		<h1><?php echo esc_html( get_admin_page_title() ); ?></h1>
		<p>
			This plugin adds the <strong>a11y widget</strong> toolbar. It gives visitors controls for
			text, colour, motion, reading, navigation and speech. It does <strong>not</strong> make the
			site WCAG, ADA or EAA compliant, and it does not repair author markup.
		</p>
		<form action="options.php" method="post">
			<?php settings_fields( 'a11y_widget' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="a11y-position">Position</label></th>
					<td>
						<select id="a11y-position" name="a11y_widget_options[position]">
							<option value="bottom-right" <?php selected( $options['position'], 'bottom-right' ); ?>>Bottom right</option>
							<option value="bottom-left" <?php selected( $options['position'], 'bottom-left' ); ?>>Bottom left</option>
						</select>
						<p class="description">Use bottom-left if a chat bubble already sits bottom-right.</p>
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="a11y-primary">Accent colour</label></th>
					<td>
						<input id="a11y-primary" type="text" class="regular-text" name="a11y_widget_options[primary]" value="<?php echo esc_attr( $options['primary'] ); ?>" pattern="#[0-9a-fA-F]{6}" />
						<p class="description">Six-digit hex, for example <code>#08613f</code>.</p>
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="a11y-lang">Language</label></th>
					<td>
						<select id="a11y-lang" name="a11y_widget_options[lang]">
							<?php foreach ( $languages as $code => $label ) : ?>
								<option value="<?php echo esc_attr( $code ); ?>" <?php selected( $options['lang'], $code ); ?>><?php echo esc_html( $label ); ?></option>
							<?php endforeach; ?>
						</select>
						<p class="description">Automatic reads the page language, then the browser.</p>
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="a11y-profile">Default profile</label></th>
					<td>
						<select id="a11y-profile" name="a11y_widget_options[default_profile]">
							<?php foreach ( $profiles as $id => $label ) : ?>
								<option value="<?php echo esc_attr( $id ); ?>" <?php selected( $options['default_profile'], $id ); ?>><?php echo esc_html( $label ); ?></option>
							<?php endforeach; ?>
						</select>
						<p class="description">Applied only when the visitor has no stored settings.</p>
					</td>
				</tr>
				<tr>
					<th scope="row">Page types</th>
					<td>
						<fieldset>
							<legend class="screen-reader-text">Load the widget on these post types</legend>
							<?php foreach ( $post_types as $type ) : ?>
								<label style="display:block;margin-bottom:4px;">
									<input type="checkbox" name="a11y_widget_options[post_types][]" value="<?php echo esc_attr( $type->name ); ?>" <?php checked( in_array( $type->name, (array) $options['post_types'], true ) ); ?> />
									<?php echo esc_html( $type->labels->singular_name ); ?> <code><?php echo esc_html( $type->name ); ?></code>
								</label>
							<?php endforeach; ?>
						</fieldset>
						<p class="description">At least one page type must be selected or nothing loads.</p>
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="a11y-excluded">Excluded paths</label></th>
					<td>
						<textarea id="a11y-excluded" class="large-text code" rows="4" name="a11y_widget_options[excluded_paths]"><?php echo esc_textarea( $options['excluded_paths'] ); ?></textarea>
						<p class="description">One path per line. Prefix match, for example <code>/checkout</code>.</p>
					</td>
				</tr>
				<tr>
					<th scope="row">Mobile</th>
					<td>
						<label>
							<input type="checkbox" name="a11y_widget_options[hide_mobile]" value="1" <?php checked( ! empty( $options['hide_mobile'] ) ); ?> />
							Hide the floating launcher below 540px
						</label>
					</td>
				</tr>
			</table>
			<?php submit_button( 'Save settings' ); ?>
		</form>
		<hr />
		<h2>Verify the install</h2>
		<ol>
			<li>Open a page of an enabled type in a private window.</li>
			<li>Confirm the launcher is visible and the panel opens by click and by <kbd>Alt</kbd> + <kbd>A</kbd>.</li>
			<li>Open an excluded path and confirm the launcher is absent.</li>
			<li>Change a setting, reload, and confirm it persisted.</li>
		</ol>
	</div>
	<?php
}

/**
 * Whether the current request should receive the widget.
 *
 * @return bool
 */
function a11y_widget_should_load() {
	if ( is_admin() || wp_doing_ajax() || is_feed() || is_robots() ) {
		return false;
	}

	$options = a11y_widget_options();
	$types   = (array) $options['post_types'];
	if ( empty( $types ) ) {
		return false;
	}

	$path = isset( $_SERVER['REQUEST_URI'] ) ? (string) wp_parse_url( wp_unslash( $_SERVER['REQUEST_URI'] ), PHP_URL_PATH ) : '';
	$path = $path ? $path : '/';
	foreach ( preg_split( '/\r\n|\r|\n/', (string) $options['excluded_paths'] ) as $prefix ) {
		$prefix = trim( $prefix );
		if ( '' !== $prefix && 0 === strpos( $path, $prefix ) ) {
			return false;
		}
	}

	if ( is_singular() ) {
		return in_array( get_post_type(), $types, true );
	}

	return true;
}

add_filter(
	'script_loader_tag',
	static function ( $tag, $handle ) {
		if ( 'a11y-widget' !== $handle ) {
			return $tag;
		}
		// Cloudflare Rocket Loader must not defer this bundle a second time.
		return str_replace( '<script ', '<script data-cfasync="false" ', $tag );
	},
	10,
	2
);

add_action(
	'wp_enqueue_scripts',
	static function () {
		if ( ! a11y_widget_should_load() ) {
			return;
		}

		$options = a11y_widget_options();
		$config  = array(
			'position'       => $options['position'],
			'primary'        => $options['primary'],
			'lang'           => $options['lang'],
			'defaultProfile' => $options['default_profile'],
		);
		if ( ! empty( $options['hide_mobile'] ) ) {
			$config['hideOnMobile'] = true;
		}

		$src = A11Y_WIDGET_URL . 'assets/a11y-widget.iife.js';
		wp_enqueue_script(
			'a11y-widget',
			$src,
			array(),
			A11Y_WIDGET_VERSION,
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);
		wp_add_inline_script(
			'a11y-widget',
			'window.a11yWidgetOptions = ' . wp_json_encode( $config ) . ';',
			'before'
		);
	},
	20
);
