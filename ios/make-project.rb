# Writes ios/VakeRush.xcodeproj: gem install xcodeproj && ruby ios/make-project.rb
# Only needed after adding or renaming a source file.
require 'xcodeproj'
Dir.chdir(__dir__)
BUNDLE = 'ge.vakerush.game'
project = Xcodeproj::Project.new('VakeRush.xcodeproj')
app = project.new_target(:application, 'VakeRush', :ios, '16.0', nil, :swift)
tests = project.new_target(:unit_test_bundle, 'VakeRushTests', :ios, '16.0', nil, :swift)
tests.add_dependency(app)
[[app, 'VakeRush'], [tests, 'VakeRushTests']].each do |target, folder|
  group = project.main_group.new_group(folder, folder)
  Dir.children(folder).sort.each do |name|
    next if name.start_with?('.')
    file = group.new_file(name)
    if name.end_with?('.swift') then target.source_build_phase.add_file_reference(file)
    elsif name != 'Info.plist' then target.resources_build_phase.add_file_reference(file)
    end
  end
end
project.build_configurations.each { |c| c.build_settings['SWIFT_VERSION'] = '5.0' }
app.build_configurations.each do |c|
  c.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => BUNDLE, 'PRODUCT_NAME' => 'VakeRush', 'INFOPLIST_FILE' => 'VakeRush/Info.plist',
    'GENERATE_INFOPLIST_FILE' => 'NO', 'ASSETCATALOG_COMPILER_APPICON_NAME' => 'AppIcon', 'TARGETED_DEVICE_FAMILY' => '1',
    'MARKETING_VERSION' => '1.0', 'CURRENT_PROJECT_VERSION' => '1', 'CODE_SIGN_STYLE' => 'Automatic', 'SWIFT_VERSION' => '5.0',
    'ENABLE_USER_SCRIPT_SANDBOXING' => 'YES', 'LD_RUNPATH_SEARCH_PATHS' => ['$(inherited)', '@executable_path/Frameworks'])
end
tests.build_configurations.each do |c|
  c.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => BUNDLE + '.tests', 'GENERATE_INFOPLIST_FILE' => 'YES', 'SWIFT_VERSION' => '5.0',
    'TEST_HOST' => '$(BUILT_PRODUCTS_DIR)/VakeRush.app/VakeRush', 'BUNDLE_LOADER' => '$(TEST_HOST)', 'CODE_SIGN_STYLE' => 'Automatic')
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(app)
scheme.set_launch_target(app)
scheme.add_test_target(tests)
scheme.save_as(project.path, 'VakeRush', true)
