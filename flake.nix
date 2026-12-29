{
  description = "Billing and Collection Management System development environment";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.11";
  };

  outputs = { self, nixpkgs }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];
      forAllSystems = f:
        nixpkgs.lib.genAttrs systems (system:
          f nixpkgs.legacyPackages.${system});
    in {
      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          packages = [
            pkgs.nodejs_22
            pkgs.python312
            pkgs.pkg-config
            pkgs.gnumake
            pkgs.gcc
            pkgs.sqlite
          ];

          shellHook = ''
            echo "Billing development shell: Node $(node --version), npm $(npm --version)"
          '';
        };
      });
    };
}
